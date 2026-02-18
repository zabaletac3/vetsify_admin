import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { PaymentStatus, PaymentEventType } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { SchedulePaymentsDto } from '../dto/handler-payment.dto';

@Injectable()
export class SchedulePaymentService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(dto: SchedulePaymentsDto, userId: string): Promise<string> {
    try {
      const paymentIds = dto.payments.map((p) => p.paymentId);
      const uniqueIds = new Set(paymentIds);

      if (uniqueIds.size !== paymentIds.length) {
        const duplicates = paymentIds.filter((id, index) => paymentIds.indexOf(id) !== index);

        throw new BadRequestException(
          `DUPLICATE_PAYMENT_IDS: ${[...new Set(duplicates)].join(', ')}`,
        );
      }

      const payments = await this.paymentModel.find({
        _id: { $in: paymentIds },
      });

      if (payments.length !== paymentIds.length) {
        const foundIds = payments.map((p) => p._id.toString());
        const notFound = paymentIds.filter((id) => !foundIds.includes(id));

        throw new NotFoundException(`PAYMENTS_NOT_FOUND: ${notFound.join(', ')}`);
      }
      const paymentMap = new Map(payments.map((p) => [p._id.toString(), p]));

      const now = new Date();
      const bulkOps = dto.payments.map((paymentItem) => {
        const payment = paymentMap.get(paymentItem.paymentId);

        if (!payment) {
          throw new NotFoundException(`PAYMENT_NOT_FOUND: ${paymentItem.paymentId}`);
        }

        const scheduledDate = new Date(paymentItem.scheduledPaymentDate);

        if (scheduledDate < now) {
          throw new BadRequestException(
            `SCHEDULED_DATE_CANNOT_BE_IN_PAST: ${paymentItem.paymentId}`,
          );
        }
        const isAfterDueDate = payment.dueDate ? scheduledDate > payment.dueDate : false;

        if (isAfterDueDate) {
          console.warn(
            `⚠️  PAYMENT_SCHEDULED_AFTER_DUE_DATE: ${payment._id} ` +
              `Scheduled: ${scheduledDate.toISOString()}, Due Date: ${payment.dueDate?.toISOString()}`,
          );
        }
        const suffix = payment._id.toString().slice(-4).toUpperCase();
        const random = Math.random().toString(36).substring(2, 5).toUpperCase();

        const serial = `EVT-${suffix}${random}`;

        const historyEvent = {
          eventType: PaymentEventType.SCHEDULED,
          previousStatus: payment.status,
          newStatus: PaymentStatus.SCHEDULED,
          timestamp: now,
          performedBy: userId,
          comments: dto?.notes,
          metadata: {
            scheduledDate: scheduledDate,
            dueDate: payment.dueDate,
            isAfterDueDate,
          },
          serial,
        };

        const updateSet: any = {
          scheduledPaymentDate: scheduledDate,
          status: PaymentStatus.SCHEDULED,
          scheduledBy: userId,
        };

        const isApprovedStatus =
          payment.status === PaymentStatus.APPROVED_TOTAL ||
          payment.status === PaymentStatus.APPROVED_PARTIAL;

        if (!isApprovedStatus) {
          updateSet.approvedAmount = payment.totalInvoiceAmount;
          updateSet.pendingApprovalBalance = 0;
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
          `ERROR_UPDATING_PAYMENTS: ${bulkResult.modifiedCount} of ${paymentIds.length} updates`,
        );
      }

      const updatedPayments = await this.paymentModel.find({
        _id: { $in: paymentIds },
      });

      return `PAYMENTS_SCHEDULED_SUCCESSFULLY: ${updatedPayments.map((p) => p._id).join(', ')}`;
    } catch (e) {
      throw new BadRequestException(e);
    }
  }
}
