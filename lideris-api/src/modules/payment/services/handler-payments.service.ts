import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { HandlerPaymentDto, PayloadByAction } from '../dto/handler-payment.dto';
import { PaymentAction } from '../enums/payment-action.enum';
import { PaymentRecords, PaymentDocument } from '../schemas/payment.schema';
import { ALLOWED_ACTIONS_BY_STATUS, canExecuteAction } from '../constants/payment-transitions';

import { ApprovePaymentsService } from './approve-payments.service';
import { SchedulePaymentService } from './schedule-payment.service';
import { SyncPaymentsService } from './sync-payments.service';
import { ExecutePaymentService } from './execute-payment.service';
import { PaymentSyncProducerService } from './payment-sync-producer.service';
import { GenerateBankPaymentFileService } from './generate-bank-payment-file.service';
import { ExecuteIndividualPaymentService } from './execute-individual-payment.service';

@Injectable()
export class HandlerPaymentsService {
  constructor(
    private readonly approveService: ApprovePaymentsService,
    private readonly scheduleService: SchedulePaymentService,
    private readonly matchService: SyncPaymentsService,
    private readonly paymentSyncProducerService: PaymentSyncProducerService,
    private readonly executePaymentService: ExecutePaymentService,
    private readonly generateBankPaymentFileService: GenerateBankPaymentFileService,
    private readonly executeIndividualPaymentService: ExecuteIndividualPaymentService,
    @InjectModel(PaymentRecords.name) private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  private readonly actionHandlers = {
    [PaymentAction.APPROVE_TOTAL]: (payload, userId) =>
      this.approveService.execute(payload, userId, PaymentAction.APPROVE_TOTAL),
    [PaymentAction.APPROVE_PARTIAL]: (payload, userId) =>
      this.approveService.execute(payload, userId, PaymentAction.APPROVE_PARTIAL),
    [PaymentAction.SCHEDULE]: (payload, userId) => this.scheduleService.execute(payload, userId),
    [PaymentAction.MATCH_PAYMENT_WITH_AGENT]: (payload, userId) =>
      this.paymentSyncProducerService.execute(payload, userId),
    [PaymentAction.EXECUTE_PAYMENT]: (payload, userId) =>
      this.executePaymentService.execute(payload, userId),
    [PaymentAction.GENERATE_BANK_FILE]: (payload, userId) =>
      this.generateBankPaymentFileService.execute(userId, payload),
    [PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL]: (payload, userId) =>
      this.executeIndividualPaymentService.execute(payload, userId),
  };

  async execute<T extends keyof PayloadByAction>(dto: HandlerPaymentDto<T>, userId: string) {
    try {
      const { action, payload } = dto;

      console.log('action', action);
      console.log('payload', payload);

      const paymentIds = this.getPaymentIds(action, payload);

      const paymentId = this.getPaymentId(action, payload);

      if (paymentId) {
        const payment = await this.paymentModel.exists({ _id: paymentId });

        if (!payment) {
          throw new BadRequestException('PAYMENT_NOT_FOUND');
        }
      }

      if (paymentIds.length > 0) {
        const payments = await this.paymentModel.find(
          { _id: { $in: paymentIds } },
          { _id: 1, status: 1, pendingExecutionBalance: 1, serial: 1, approvedAmount: 1 },
        );

        for (const payment of payments) {
          if (!canExecuteAction(payment.status, action)) {
            const allowedActions = ALLOWED_ACTIONS_BY_STATUS[payment.status] || [];

            throw new BadRequestException(
              `ACTION_NOT_ALLOWED: ${action} not allowed in state ${payment.status}. Allowed actions: [${allowedActions.join(', ')}]`,
            );
          }

          console.log(payment);

          if (action === PaymentAction.EXECUTE_PAYMENT) {
            if (payment.pendingExecutionBalance <= 0) {
              throw new BadRequestException(
                `PAYMENT_ALREADY_EXECUTED: Payment ${payment.serial} has no pending execution balance (Approved: ${payment.approvedAmount}, Pending: ${payment.pendingExecutionBalance})`,
              );
            }
          }
        }
      }

      const handler = this.actionHandlers[dto.action];

      if (!handler) {
        throw new BadRequestException(`HANDLER_NOT_IMPLEMENTED: ${dto.action}`);
      }

      return await handler(dto.payload, userId);
    } catch (error) {
      throw new BadRequestException(error);
    }
  }

  private getPaymentIds(action: PaymentAction, payload: any): Types.ObjectId[] {
    if (action === PaymentAction.MATCH_PAYMENT_WITH_AGENT) return [];

    if (payload.payments && Array.isArray(payload.payments)) {
      return payload.payments.map((p) => new Types.ObjectId(p.paymentId));
    }

    return [];
  }

  private getPaymentId(action: PaymentAction, payload: any): Types.ObjectId {
    if (action === PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL) {
      return new Types.ObjectId(payload.paymentId);
    }

    return null;
  }
}
