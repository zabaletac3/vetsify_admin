import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, ClientSession, Connection } from 'mongoose';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';

import { PaymentEventType, PaymentOriginType } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { ExecutePaymentDto } from '../dto/handler-payment.dto';
import {
  PaymentEventStatus,
  PurchaseOrderPaymentStatus,
} from '../../purchase-order/payment-events/payment-event.enum';
import { calculatePaymentStatusAfterExecution } from '../helpers/payment-status.helper';

@Injectable()
export class ExecutePaymentService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(payload: ExecutePaymentDto, userId: Types.ObjectId): Promise<string> {
    const session: ClientSession = await this.connection.startSession();

    session.startTransaction();

    try {
      const { payments, bankReference, paymentMethod } = payload;

      const paymentsFound = await this.paymentModel
        .find(
          {
            _id: { $in: payments.map((payment) => payment.paymentId) },
          },
          {
            _id: 1,
            serial: 1,
            approvedAmount: 1,
            executedAmount: 1,
            pendingExecutionBalance: 1,
            pendingApprovalBalance: 1,
            totalInvoiceAmount: 1,
            executions: 1,
            origin: 1,
            purchaseOrderId: 1,
            paymentEventId: 1,
          },
        )
        .session(session);

      if (paymentsFound.length !== payments.length) {
        throw new BadRequestException(
          `PAYMENTS_NOT_FOUND: ${payments.map((payment) => payment.paymentId)}`,
        );
      }

      // Validation loop: check each payment can be executed
      for (const payment of payments) {
        const paymentFound = paymentsFound.find(
          (foundPayment) => foundPayment._id.toString() === payment.paymentId.toString(),
        );

        if (payment.amount <= 0) {
          throw new BadRequestException(
            `INVALID_EXECUTION_AMOUNT: Payment ${paymentFound.serial} - Amount must be positive`,
          );
        }

        const totalExecuted = (paymentFound.executions || []).reduce(
          (sum, execution) => sum + execution.amount,
          0,
        );

        const availableToExecute = paymentFound.approvedAmount - totalExecuted;

        if (payment.amount > availableToExecute) {
          throw new BadRequestException(
            `EXECUTION_EXCEEDS_APPROVED: Payment ${paymentFound.serial} - Cannot execute ${payment.amount}, only ${availableToExecute} available`,
          );
        }
      }

      // Bulk operations: execute payments
      const paymentBulkOperations = payments.map((payment) => {
        const paymentFound = paymentsFound.find(
          (foundPayment) => foundPayment._id.toString() === payment.paymentId.toString(),
        );

        const totalExecuted = (paymentFound.executions || []).reduce(
          (sum, execution) => sum + execution.amount,
          0,
        );
        const newExecutedAmount = totalExecuted + payment.amount;
        const pendingExecutionBalance = paymentFound.approvedAmount - newExecutedAmount;

        const newStatus = calculatePaymentStatusAfterExecution({
          pendingExecutionBalance,
          pendingApprovalBalance: paymentFound.pendingApprovalBalance,
        });

        return {
          updateOne: {
            filter: { _id: payment.paymentId },
            update: {
              $set: {
                status: newStatus,
                executedBy: userId,
                executionDate: payment.paymentDate,
                executedAmount: newExecutedAmount,
                paymentAmount: newExecutedAmount,
                pendingExecutionBalance: pendingExecutionBalance,
              },
              $push: {
                executions: {
                  _id: new Types.ObjectId(),
                  paymentMethod: paymentMethod,
                  amount: payment.amount,
                  remainingAmount: pendingExecutionBalance,
                  executedAt: payment.paymentDate,
                  reference: payment.reference || bankReference,
                  executedBy: userId,
                  notes: payment.reference,
                },
                history: {
                  _id: new Types.ObjectId(),
                  eventType: PaymentEventType.PAYMENT_EXECUTED,
                  newStatus: newStatus,
                  timestamp: new Date(),
                  performedBy: userId,
                  description: `Executed ${payment.amount}. Remaining to execute: ${pendingExecutionBalance}`,
                  metadata: {
                    executedAmount: payment.amount,
                    totalExecuted: newExecutedAmount,
                    pendingExecutionBalance: pendingExecutionBalance,
                    bankReference: payment.reference || bankReference,
                    executionDate: payment.paymentDate,
                  },
                },
              },
            },
          },
        };
      });

      const result = await this.paymentModel.bulkWrite(paymentBulkOperations, { session });

      // Update purchase orders
      await this.updatePurchaseOrders(paymentsFound, session);

      // Commit transaction
      await session.commitTransaction();

      return `PAYMENTS_EXECUTED: ${result.modifiedCount}`;
    } catch (error) {
      await session.abortTransaction();
      throw new BadRequestException(error);
    } finally {
      session.endSession();
    }
  }

  /**
   * Actualiza los purchase orders usando bulkWrite
   */
  private async updatePurchaseOrders(
    paymentsFound: PaymentDocument[],
    session: ClientSession,
  ): Promise<void> {
    // Filtrar pagos con purchase order
    const paymentsWithPurchaseOrder = paymentsFound.filter(
      (payment) =>
        payment.origin?.originType === PaymentOriginType.PURCHASE_ORDER &&
        payment.purchaseOrderId &&
        payment.paymentEventId,
    );

    if (paymentsWithPurchaseOrder.length === 0) {
      return;
    }

    // Agrupar por purchase order ID
    const purchaseOrderMap = new Map<string, PaymentDocument[]>();

    for (const payment of paymentsWithPurchaseOrder) {
      const purchaseOrderId = payment.purchaseOrderId.toString();

      if (!purchaseOrderMap.has(purchaseOrderId)) {
        purchaseOrderMap.set(purchaseOrderId, []);
      }

      purchaseOrderMap.get(purchaseOrderId).push(payment);
    }

    // Query todos los purchase orders
    const purchaseOrderIds = Array.from(purchaseOrderMap.keys()).map(
      (id) => new Types.ObjectId(id),
    );

    const purchaseOrders = await this.purchaseOrderModel
      .find(
        { _id: { $in: purchaseOrderIds } },
        { _id: 1, paymentEvents: 1, summary: 1, totalPaid: 1 },
      )
      .session(session);

    // Construir bulk operations
    const purchaseOrderBulkOperations = [];

    for (const purchaseOrder of purchaseOrders) {
      const paymentsForThisPurchaseOrder = purchaseOrderMap.get(purchaseOrder._id.toString()) || [];

      const eventUpdates: Record<string, Types.ObjectId | PaymentEventStatus> = {};
      let newTotalPaid = 0;

      for (const event of purchaseOrder.paymentEvents || []) {
        // Buscar si hay un pago asociado a este evento
        const associatedPayment = paymentsForThisPurchaseOrder.find(
          (payment) => payment.paymentEventId?.toString() === event._id.toString(),
        );

        if (!associatedPayment) {
          // Este evento no tiene pago asociado en este batch
          // Mantener el estado actual si ya estaba pagado
          if (event.status === PaymentEventStatus.PAID) {
            newTotalPaid += event.amount;
          }
          continue;
        }

        // Calcular total ejecutado de este pago
        const totalExecutedForPayment = (associatedPayment.executions || []).reduce(
          (sum, execution) => sum + execution.amount,
          0,
        );

        // Determinar estado del evento
        let eventNewStatus: PaymentEventStatus;

        if (totalExecutedForPayment >= event.amount) {
          eventNewStatus = PaymentEventStatus.PAID;
          newTotalPaid += event.amount;
        } else if (totalExecutedForPayment > 0) {
          eventNewStatus = PaymentEventStatus.PARTIALLY_PAID;
        } else {
          eventNewStatus = PaymentEventStatus.PENDING;
        }

        // Buscar índice del evento para actualizar
        const eventIndex = purchaseOrder.paymentEvents.findIndex(
          (e) => e._id.toString() === event._id.toString(),
        );

        if (eventIndex !== -1) {
          eventUpdates[`paymentEvents.${eventIndex}.paymentId`] = associatedPayment._id;
          eventUpdates[`paymentEvents.${eventIndex}.status`] = eventNewStatus;
        }
      }

      // Calcular payment status del purchase order
      const totalAmount = purchaseOrder.summary?.total || 0;
      const pendingPayment = totalAmount - newTotalPaid;

      let paymentStatus: PurchaseOrderPaymentStatus;

      if (newTotalPaid === 0) {
        paymentStatus = PurchaseOrderPaymentStatus.UNPAID;
      } else if (pendingPayment > 0) {
        paymentStatus = PurchaseOrderPaymentStatus.PARTIALLY_PAID;
      } else {
        paymentStatus = PurchaseOrderPaymentStatus.FULLY_PAID;
      }

      purchaseOrderBulkOperations.push({
        updateOne: {
          filter: { _id: purchaseOrder._id },
          update: {
            $set: {
              ...eventUpdates,
              totalPaid: newTotalPaid,
              pendingPayment,
              paymentStatus,
            },
          },
        },
      });
    }

    // Execute bulk write
    if (purchaseOrderBulkOperations.length > 0) {
      await this.purchaseOrderModel.bulkWrite(purchaseOrderBulkOperations, { session });
    }
  }
}
