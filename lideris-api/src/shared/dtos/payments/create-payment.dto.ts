import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@shared/enum/generic.enum';
import { PaymentMethod, PaymentStatus } from '@shared/enum/payment.enum';
import { Types } from 'mongoose';

export class CreatePaymentDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  purchaseOrderId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  company: Types.ObjectId;

  @ApiProperty({ type: Number, required: true, minimum: 0, example: 10000 })
  amount: number;

  @ApiProperty({ type: Number, required: true, minimum: 0, example: 10000 })
  taxes: number;

  @ApiProperty({
    type: String,
    enum: Currency,
    example: Currency.COP,
  })
  currency: Currency;

  @ApiProperty({
    type: String,
    enum: PaymentMethod,
    example: PaymentMethod.BANK_TRANSFER,
  })
  paymentMethod: PaymentMethod;

  @ApiProperty({ type: String, required: true, example: '1234567890' })
  paymentReference: string;

  @ApiProperty({ type: Date, required: true, example: new Date().toISOString() })
  paymentDate: Date;

  @ApiProperty({
    type: String,
    enum: PaymentStatus,
    example: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  @ApiProperty({ type: String, required: false, example: 'Pago realizado' })
  notes?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  reportedBy?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  verifiedBy?: Types.ObjectId;
}
