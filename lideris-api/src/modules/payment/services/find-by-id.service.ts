import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { CategoryStatus } from '@shared/enum/categories-suppliers.enum';

import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { FindByIdResponse, FindPaymentByIdDto } from '../dto/payment-by-id.dto';

@Injectable()
export class FindByIdService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(id: string, dto: FindPaymentByIdDto): Promise<FindByIdResponse> {
    try {
      const {
        historySkip = 0,
        historyLimit = 10,
        historySearch,
        executionsSkip = 0,
        executionsLimit = 10,
        executionsSearch,
      } = dto;

      const historySkipNum = Number(historySkip);
      const historyLimitNum = Number(historyLimit);
      const executionsSkipNum = Number(executionsSkip);
      const executionsLimitNum = Number(executionsLimit);

      const payment = await this.paymentModel.findById(id, null, { virtuals: true }).populate([
        {
          path: 'internalClassification.departmentId',
          options: { lean: true, projection: { _id: 1, name: 1 } },
        },
        {
          path: 'internalClassification.areaId',
          options: { lean: true, projection: { _id: 1, name: 1 } },
        },
        {
          path: 'supplierId',
          options: {
            lean: true,
            populate: [
              {
                path: 'category',
                match: {
                  status: CategoryStatus.ACTIVE,
                },
                options: { lean: true, projection: { _id: 1, name: 1, type: 1 } },
              },
            ],
            projection: {
              _id: 1,
              name: 1,
              TypeIdentification: 1,
              identificationNumber: 1,
              typeSupplier: 1,
              bankAccount: 1,
              bankNumber: 1,
              bankAccountType: 1,
              certificateBank: 1,
            },
          },
        },
        {
          path: 'purchaseOrderId',
          options: {
            lean: true,
            populate: [
              {
                path: 'paymentSupportDocuments',
                options: { lean: true },
              },
            ],
            projection: {
              paymentSupportDocuments: 1,
              documentUrls: 1,
              documentUrlSnapshots: 1,
            },
          },
        },
        {
          path: 'history.performedBy',
          model: 'User',
          options: {
            lean: true,
            projection: { _id: 1, fullName: 1, email: 1, name: 1, lastName: 1, position: 1 },
            populate: {
              path: 'position',
              model: 'Position',
              options: { lean: true, projection: { _id: 1, name: 1 } },
            },
          },
        },
        {
          path: 'executions.executedBy',
          model: 'User',
          options: {
            lean: true,
            projection: { _id: 1, fullName: 1, email: 1, name: 1, lastName: 1, position: 1 },
            populate: {
              path: 'position',
              model: 'Position',
              options: { lean: true, projection: { _id: 1, name: 1 } },
            },
          },
        },
        {
          path: 'approvedBy',
          model: 'User',
          options: {
            lean: true,
            projection: { _id: 1, fullName: 1, email: 1, name: 1, lastName: 1, position: 1 },
            populate: {
              path: 'position',
              model: 'Position',
              options: { lean: true, projection: { _id: 1, name: 1 } },
            },
          },
        },
        {
          path: 'createdBy',
          model: 'User',
          options: {
            lean: true,
            projection: { _id: 1, fullName: 1, email: 1, name: 1, lastName: 1, position: 1 },
            populate: {
              path: 'position',
              model: 'Position',
              options: { lean: true, projection: { _id: 1, name: 1 } },
            },
          },
        },
        {
          path: 'scheduledBy',
          model: 'User',
          options: {
            lean: true,
            projection: { _id: 1, fullName: 1, email: 1, name: 1, lastName: 1, position: 1 },
            populate: {
              path: 'position',
              model: 'Position',
              options: { lean: true, projection: { _id: 1, name: 1 } },
            },
          },
        },
      ]);

      if (!payment) {
        throw new NotFoundException('PAYMENT_NOT_FOUND');
      }

      for (const element of payment.linkedInvoices) {
        if (!element.dueDate) {
          element.daysToDue = 0;
          continue;
        }

        const diffDays = this.calculateDaysToDue(element.dueDate);

        element.daysToDue = diffDays;
      }

      payment.origin.daysToLimit = this.calculateDaysToDue(payment.origin.limitDate);

      let filteredHistory = payment.history || [];

      if (historySearch?.trim()) {
        const searchTerm = historySearch.trim().toLowerCase();

        filteredHistory = filteredHistory.filter((h) => {
          if (h.eventType?.toLowerCase().includes(searchTerm)) return true;
          if (h.description?.toLowerCase().includes(searchTerm)) return true;
          if (h.previousStatus?.toLowerCase().includes(searchTerm)) return true;
          if (h.newStatus?.toLowerCase().includes(searchTerm)) return true;
          if (h.serial?.toLowerCase().includes(searchTerm)) return true;
          if ((h.performedBy as any)?.fullName?.toLowerCase().includes(searchTerm)) return true;

          return false;
        });
      }

      let filteredExecutions = payment.executions || [];

      if (executionsSearch?.trim()) {
        const searchTerm = executionsSearch.trim().toLowerCase();

        filteredExecutions = filteredExecutions.filter((e) => {
          if (e.paymentMethod?.toLowerCase().includes(searchTerm)) return true;
          if (e.amount?.toString().toLowerCase().includes(searchTerm)) return true;
          if (e.reference?.toLowerCase().includes(searchTerm)) return true;
          if (e.notes?.toLowerCase().includes(searchTerm)) return true;
          if (e.serial?.toLowerCase().includes(searchTerm)) return true;
          if ((e.executedBy as any)?.fullName?.toLowerCase().includes(searchTerm)) return true;

          return false;
        });
      }

      const totalHistory = filteredHistory.length;
      const totalHistoryPages = Math.ceil(totalHistory / historyLimitNum);

      const totalExecutions = filteredExecutions.length;
      const totalExecutionsPages = Math.ceil(totalExecutions / executionsLimitNum);

      payment.history = filteredHistory.slice(historySkipNum, historySkipNum + historyLimitNum);
      payment.executions = filteredExecutions.slice(
        executionsSkipNum,
        executionsSkipNum + executionsLimitNum,
      );

      return {
        payment,
        totalHistory,
        totalHistoryPages,
        totalExecutions,
        totalExecutionsPages,
      };
    } catch (error) {
      console.log(error);
      throw new BadRequestException(error);
    }
  }

  private calculateDaysToDue(dueDate: Date) {
    const MS_PER_DAY = 86400000;

    // hoy en UTC (00:00)
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    const dueUtc = Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth(), dueDate.getUTCDate());

    const diffDays = Math.floor((dueUtc - todayUtc) / MS_PER_DAY);

    return diffDays;
  }
}
