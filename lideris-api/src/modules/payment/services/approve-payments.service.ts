import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { PaymentStatus, PaymentEventType } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { ApprovePaymentDto } from '../dto/handler-payment.dto';
import { PaymentAction } from '../enums/payment-action.enum';

@Injectable()
export class ApprovePaymentsService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(dto: ApprovePaymentDto, userId: string, action: PaymentAction): Promise<string> {
    try {
      const paymentIds = dto.payments.map((p) => p.paymentId);
      const uniqueIds = new Set(paymentIds);

      if (uniqueIds.size !== paymentIds.length) {
        const duplicates = paymentIds.filter((id, index) => paymentIds.indexOf(id) !== index);

        throw new BadRequestException(
          `DUPLICATE_PAYMENT_IDS: ${[...new Set(duplicates)].join(', ')}`,
        );
      }

      const payments = await this.paymentModel.find(
        { _id: { $in: paymentIds } },
        {
          pendingApprovalBalance: 1,
          pendingExecutionBalance: 1,
          approvedAmount: 1,
          totalInvoiceAmount: 1,
          paymentAmount: 1,
          status: 1,
          beneficiary: 1,
        },
      );

      if (payments.length !== paymentIds.length) {
        const foundIds = payments.map((p) => p._id.toString());
        const notFound = paymentIds.filter((id) => !foundIds.includes(id));

        throw new NotFoundException(`PAYMENTS_NOT_FOUND: ${notFound.join(', ')}`);
      }

      const paymentMap = new Map(payments.map((p) => [p._id.toString(), p]));

      const bulkOps = dto.payments.map((paymentItem) => {
        const payment = paymentMap.get(paymentItem.paymentId);

        if (!payment) {
          throw new NotFoundException(`PAYMENT_NOT_FOUND: ${paymentItem.paymentId}`);
        }

        let newBankingInfo = null;

        if (paymentItem.bankAccountNumber) {
          const bankAccount = payment.beneficiary.bankingInfoAvailable.find(
            (acc) => acc.accountNumber === paymentItem.bankAccountNumber,
          );

          if (!bankAccount) {
            throw new BadRequestException(
              `BANK_ACCOUNT_NOT_FOUND_IN_BENEFICIARY: ${paymentItem.bankAccountNumber}`,
            );
          }

          newBankingInfo = bankAccount;
        }

        if (paymentItem.approvedAmount <= 0) {
          throw new BadRequestException(
            `APPROVED_AMOUNT_MUST_BE_POSITIVE: ${paymentItem.paymentId}`,
          );
        }
        if (
          payment.status === PaymentStatus.APPROVED_TOTAL ||
          payment.pendingApprovalBalance <= 0
        ) {
          throw new BadRequestException(
            `PAYMENT_ALREADY_APPROVED: ${paymentItem.paymentId} - status: ${payment.status}, pending: ${payment.pendingApprovalBalance}`,
          );
        }

        const currentApproved = payment.approvedAmount || 0;
        const totalAfterApproval = currentApproved + paymentItem.approvedAmount;

        if (totalAfterApproval > payment.totalInvoiceAmount) {
          throw new BadRequestException(
            `APPROVED_AMOUNT_EXCEEDS_PAYMENT_AMOUNT: Total approved (${totalAfterApproval}) exceeds registered payment amount (${payment.totalInvoiceAmount}) for paymentId: ${paymentItem.paymentId}`,
          );
        }

        const previousApproved = payment.approvedAmount || 0;
        const newApprovedAmount = previousApproved + paymentItem.approvedAmount;

        const pendingApprovalBalance = payment.totalInvoiceAmount - newApprovedAmount;
        const pendingExecutionBalance =
          (payment.pendingExecutionBalance || 0) + paymentItem.approvedAmount;

        const newApprovedPercentage = (newApprovedAmount / payment.totalInvoiceAmount) * 100;

        const isFullyApproved = pendingApprovalBalance <= 0;

        if (action === PaymentAction.APPROVE_TOTAL && !isFullyApproved) {
          throw new BadRequestException(
            `INCONSISTENT_ACTION: Action is APPROVE_TOTAL but payment ${paymentItem.paymentId} will not be fully approved. Remaining to approve: ${pendingApprovalBalance}`,
          );
        }

        if (action === PaymentAction.APPROVE_PARTIAL && isFullyApproved) {
          throw new BadRequestException(
            `INCONSISTENT_ACTION: Action is APPROVE_PARTIAL but payment ${paymentItem.paymentId} will be fully approved.`,
          );
        }

        const newStatus = isFullyApproved
          ? PaymentStatus.APPROVED_TOTAL
          : PaymentStatus.APPROVED_PARTIAL;

        const suffix = payment._id.toString().slice(-4).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();

        const serial = `EVT-${suffix}${random}`;

        const historyEvent = {
          eventType: isFullyApproved
            ? PaymentEventType.APPROVED
            : PaymentEventType.PARTIAL_APPROVED,
          previousStatus: payment.status,
          newStatus,
          timestamp: new Date(),
          performedBy: userId,
          comments: dto.comments,
          metadata: {
            approvedInThisAction: paymentItem.approvedAmount,
            totalApproved: newApprovedAmount,
            pendingApprovalBalance: pendingApprovalBalance,
            pendingExecutionBalance: pendingExecutionBalance,
            approvedPercentage: newApprovedPercentage,
          },
          serial,
        };

        const updateSet: any = {
          approvedAmount: newApprovedAmount,
          pendingApprovalBalance: pendingApprovalBalance,
          pendingExecutionBalance: pendingExecutionBalance,
          approvedPercentage: newApprovedPercentage,
          isPartialPayment: !isFullyApproved,
          status: newStatus,
          approvedBy: userId,
          approvalDate: new Date(),
        };

        if (newBankingInfo) {
          updateSet['beneficiary.bankingInfo'] = newBankingInfo;
        }

        return {
          updateOne: {
            filter: { _id: payment._id },
            update: {
              $set: updateSet,
              $push: {
                history: historyEvent,
              },
            },
          },
        };
      });

      const bulkResult = await this.paymentModel.bulkWrite(bulkOps);

      if (bulkResult.modifiedCount !== paymentIds.length) {
        throw new BadRequestException(
          `ERROR_UPDATING_PAYMENTS: ${bulkResult.modifiedCount} of ${paymentIds.length} payments were updated`,
        );
      }
      const updatedPayments = await this.paymentModel.find({
        _id: { $in: paymentIds },
      });

      return `PAYMENTS_APPROVED_SUCCESSFULLY: ${updatedPayments.map((p) => p._id).join(', ')}`;
    } catch (e) {
      throw new BadRequestException(e);
    }
  }
}
