import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BankAccount } from '@shared/enum/supplier.enum';

import { PaymentAction } from '../enums/payment-action.enum';
import { PaymentMethodType, PaymentTransactionResult } from '../enums/payment.enum';

import { SyncPaymentsDto } from './sync-payments.dto';

export type PayloadByAction = {
  [PaymentAction.APPROVE_TOTAL]: ApprovePaymentDto;
  [PaymentAction.APPROVE_PARTIAL]: ApprovePaymentDto;
  [PaymentAction.SCHEDULE]: SchedulePaymentsDto;
  [PaymentAction.MATCH_PAYMENT_WITH_AGENT]: SyncPaymentsDto;
  [PaymentAction.EXECUTE_PAYMENT]: ExecutePaymentDto;
  [PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL]: ExecutePaymentDto;
  [PaymentAction.GENERATE_BANK_FILE]: GenerateBankPaymentFileDto;
};

export class ApprovePaymentItemDto {
  @ApiProperty({ type: String, example: '69354510a261412210144444' })
  paymentId: string;

  @ApiProperty({ type: Number, example: 300000 })
  approvedAmount: number;

  @ApiPropertyOptional({ type: String, example: '123456789' })
  bankAccountNumber?: string;
}

export class PaymentItemExecutePayload {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({ type: Number })
  amount: number;

  @ApiProperty({ type: Date })
  paymentDate: Date;

  @ApiProperty({ type: String })
  reference: string;
}

export class ApprovePaymentDto {
  @ApiProperty({
    type: [ApprovePaymentItemDto],
    example: [{ paymentId: '69354510a261412210144444', approvedAmount: 300000 }],
  })
  payments: ApprovePaymentItemDto[];

  @ApiPropertyOptional({ type: String, example: 'Payment approved by CEO' })
  comments?: string;
}

export class SchedulePaymentItemDto {
  @ApiProperty({ type: String, example: '69354510a261412210144444' })
  paymentId: string;

  @ApiProperty({ type: Date })
  scheduledPaymentDate: Date;
}

export class SchedulePaymentsDto {
  @ApiProperty({
    type: [SchedulePaymentItemDto],
    example: [{ paymentId: '69354510a261412210144444', scheduledPaymentDate: '2022-01-01' }],
  })
  payments: SchedulePaymentItemDto[];

  @ApiPropertyOptional({ type: String })
  notes?: string;
}

export class ExecutePaymentDto {
  @ApiProperty({ type: [PaymentItemExecutePayload] })
  payments: PaymentItemExecutePayload[];

  @ApiPropertyOptional({ type: String })
  bankReference?: string;

  @ApiPropertyOptional({ type: String })
  paymentMethod?: PaymentMethodType;
}

export class ExecuteIndividualPaymentDto {
  @ApiProperty({ type: String })
  paymentId: string;

  @ApiProperty({
    type: String,
    enum: PaymentTransactionResult,
    example: PaymentTransactionResult.SUCCESS,
  })
  transactionResult: PaymentTransactionResult;

  @ApiProperty({ type: Date, example: '2022-01-01' })
  paymentExecutionDate: Date;

  @ApiProperty({ type: String, example: 'https://example.com/bank-receipt.pdf' })
  bankReceiptUrl: string;

  @ApiPropertyOptional({ type: String, example: '123456789' })
  reference?: string;

  @ApiPropertyOptional({ type: String, example: 'Payment failed' })
  failedReason?: string;
}

export class GenerateBankPaymentFileDto {
  @ApiProperty({
    type: [String],
    example: ['69354510a261412210144444', '69354510a261412210144445'],
    required: true,
    description: 'IDs de los pagos para generar el plano de pago',
  })
  payments: string[];

  @ApiPropertyOptional({ type: String, example: '69354510a261412210144444' })
  companyId?: string;

  @ApiProperty({
    enum: BankAccount,
    required: true,
    example: BankAccount.BANCO_DE_BOGOTA,
    description: 'Banco para generar el plano de pago',
  })
  bank: BankAccount;
}

export class HandlerPaymentDto<T extends keyof PayloadByAction = keyof PayloadByAction> {
  @ApiProperty({
    enum: PaymentAction,
    required: true,
    example: PaymentAction.APPROVE_TOTAL,
    description: 'Acción a ejecutar sobre el pago',
  })
  action: T;

  @ApiProperty({
    type: Object,
    description: 'Payload específico según la acción',
    required: true,
  })
  payload: PayloadByAction[T];
}
