import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, ClientSession, Connection } from 'mongoose';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';

import { ExecuteIndividualPaymentDto } from '../dto/handler-payment.dto';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import {
  PaymentEventType,
  PaymentOriginType,
  PaymentStatus,
  PaymentTransactionResult,
} from '../enums/payment.enum';
import {
  PaymentEventStatus,
  PurchaseOrderPaymentStatus,
} from '../../purchase-order/payment-events/payment-event.enum';
import { calculatePaymentStatusAfterExecution } from '../helpers/payment-status.helper';

@Injectable()
export class ExecuteIndividualPaymentService {
  constructor(
    @InjectModel(PaymentRecords.name) private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(payload: ExecuteIndividualPaymentDto, userId: string): Promise<string> {
    const session: ClientSession = await this.connection.startSession();

    session.startTransaction();

    try {
      // Query payment with only needed fields
      const payment = await this.paymentModel
        .findById(payload.paymentId, {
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
          'beneficiary.bankingInfo.accountType': 1,
        })
        .session(session);

      if (!payment) {
        throw new BadRequestException('PAYMENT_NOT_FOUND');
      }

      // Handle failed transaction
      if (payload.transactionResult === PaymentTransactionResult.FAILED) {
        await this.paymentModel.updateOne(
          { _id: payment._id },
          {
            $set: {
              status: PaymentStatus.BANK_ERROR,
              executedBy: userId,
              executionDate: payload.paymentExecutionDate,
              bankErrorMessage: payload.failedReason,
            },
            $push: {
              history: {
                _id: new Types.ObjectId(),
                eventType: PaymentEventType.BANK_ERROR,
                newStatus: PaymentStatus.BANK_ERROR,
                timestamp: new Date(),
                performedBy: userId,
                description: `Payment execution failed: ${payload.failedReason}`,
                metadata: {
                  executionDate: payload.paymentExecutionDate,
                  bankReceiptUrl: payload.bankReceiptUrl,
                  failedReason: payload.failedReason,
                },
              },
            },
          },
          { session },
        );

        await session.commitTransaction();

        return `PAYMENT_EXECUTION_FAILED: ${payment.serial}`;
      }

      // Handle successful transaction
      // Calculate total executed
      const totalExecuted = (payment.executions || []).reduce(
        (sum, execution) => sum + execution.amount,
        0,
      );

      const executionAmount = payment.approvedAmount;
      const newExecutedAmount = totalExecuted + executionAmount;
      const pendingExecutionBalance = payment.approvedAmount - newExecutedAmount;

      // Validate execution amount
      const availableToExecute = payment.approvedAmount - totalExecuted;

      if (executionAmount > availableToExecute) {
        throw new BadRequestException(
          `EXECUTION_EXCEEDS_APPROVED: Payment ${payment.serial} - Cannot execute ${executionAmount}, only ${availableToExecute} available`,
        );
      }

      if (executionAmount <= 0) {
        throw new BadRequestException(
          `INVALID_EXECUTION_AMOUNT: Payment ${payment.serial} - Amount must be positive`,
        );
      }

      // Calculate new status
      const newStatus = calculatePaymentStatusAfterExecution({
        pendingExecutionBalance,
        pendingApprovalBalance: payment.pendingApprovalBalance,
      });

      // Update payment
      await this.paymentModel.updateOne(
        { _id: payment._id },
        {
          $set: {
            status: newStatus,
            executedBy: userId,
            executionDate: payload.paymentExecutionDate,
            executedAmount: newExecutedAmount,
            paymentAmount: newExecutedAmount,
            pendingExecutionBalance: pendingExecutionBalance,
          },
          $push: {
            executions: {
              _id: new Types.ObjectId(),
              paymentMethod: payment.beneficiary?.bankingInfo?.accountType || 'transfer',
              amount: executionAmount,
              remainingAmount: pendingExecutionBalance,
              executedAt: payload.paymentExecutionDate,
              reference: payload?.reference || '',
              executedBy: userId,
              notes: `Individual execution - ${payload?.reference || ''}`,
            },
            history: {
              _id: new Types.ObjectId(),
              eventType: PaymentEventType.PAYMENT_EXECUTED,
              newStatus: newStatus,
              timestamp: new Date(),
              performedBy: userId,
              description: `Executed ${executionAmount}. Remaining to execute: ${pendingExecutionBalance}`,
              metadata: {
                executedAmount: executionAmount,
                totalExecuted: newExecutedAmount,
                pendingExecutionBalance: pendingExecutionBalance,
                bankReference: payload?.reference || '',
                executionDate: payload.paymentExecutionDate,
                bankReceiptUrl: payload.bankReceiptUrl,
              },
            },
          },
        },
        { session },
      );

      // Update purchase order if applicable
      await this.updatePurchaseOrder(payment, session);

      // Commit transaction
      await session.commitTransaction();

      return `PAYMENT_EXECUTED: ${payment.serial}`;
    } catch (error) {
      await session.abortTransaction();
      throw new BadRequestException(error.message || error);
    } finally {
      session.endSession();
    }
  }

  /**
   * Actualiza el purchase order si el pago tiene origen en una orden de compra
   */
  private async updatePurchaseOrder(
    payment: PaymentDocument,
    session: ClientSession,
  ): Promise<void> {
    // Verificar si el pago tiene purchase order asociado
    if (
      payment.origin?.originType !== PaymentOriginType.PURCHASE_ORDER ||
      !payment.purchaseOrderId ||
      !payment.paymentEventId
    ) {
      return;
    }

    // Query purchase order
    const purchaseOrder = await this.purchaseOrderModel
      .findById(payment.purchaseOrderId, {
        _id: 1,
        paymentEvents: 1,
        summary: 1,
        totalPaid: 1,
      })
      .session(session);

    if (!purchaseOrder) {
      return;
    }

    // Calcular total ejecutado del pago
    const totalExecutedForPayment = (payment.executions || []).reduce(
      (sum, execution) => sum + execution.amount,
      0,
    );

    // Encontrar el evento de pago correspondiente
    const eventIndex = purchaseOrder.paymentEvents.findIndex(
      (e) => e._id.toString() === payment.paymentEventId.toString(),
    );

    if (eventIndex === -1) {
      return;
    }

    const event = purchaseOrder.paymentEvents[eventIndex];

    // Determinar estado del evento
    let eventNewStatus: PaymentEventStatus;

    if (totalExecutedForPayment >= event.amount) {
      eventNewStatus = PaymentEventStatus.PAID;
    } else if (totalExecutedForPayment > 0) {
      eventNewStatus = PaymentEventStatus.PARTIALLY_PAID;
    } else {
      eventNewStatus = PaymentEventStatus.PENDING;
    }

    // Calcular nuevo totalPaid del purchase order
    let newTotalPaid = 0;

    for (const e of purchaseOrder.paymentEvents || []) {
      if (e._id.toString() === event._id.toString()) {
        // Este es el evento que estamos actualizando
        if (eventNewStatus === PaymentEventStatus.PAID) {
          newTotalPaid += e.amount;
        }
      } else if (e.status === PaymentEventStatus.PAID) {
        // Eventos ya pagados
        newTotalPaid += e.amount;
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

    // Update purchase order
    await this.purchaseOrderModel.updateOne(
      { _id: purchaseOrder._id },
      {
        $set: {
          [`paymentEvents.${eventIndex}.paymentId`]: payment._id,
          [`paymentEvents.${eventIndex}.status`]: eventNewStatus,
          totalPaid: newTotalPaid,
          pendingPayment,
          paymentStatus,
        },
      },
      { session },
    );
  }
}
