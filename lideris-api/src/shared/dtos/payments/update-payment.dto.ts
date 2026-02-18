import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@shared/enum/generic.enum';
import { PaymentMethod, PaymentSources, PaymentStatus } from '@shared/enum/payment.enum';
import { Types } from 'mongoose';

export class UpdatePaymentDto {
  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  purchaseOrderId?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
  })
  company?: Types.ObjectId;

  @ApiProperty({ type: Number, required: false, minimum: 0, example: 10000 })
  amount?: number;

  @ApiProperty({ type: Number, required: false, minimum: 0, example: 10000 })
  taxes?: number;

  @ApiProperty({
    enum: Currency,
    required: false,
    example: Currency.COP,
  })
  currency?: Currency;

  @ApiProperty({
    enum: PaymentMethod,
    required: false,
    example: PaymentMethod.BANK_TRANSFER,
  })
  paymentMethod?: PaymentMethod;

  @ApiProperty({
    enum: PaymentSources,
    required: false,
    example: PaymentSources.BANCO_DE_BOGOTA,
  })
  paymentSource?: PaymentSources;

  @ApiProperty({ type: String, required: false, example: '1234567890' })
  paymentReference?: string;

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date().toISOString(),
  })
  paymentDate?: Date;

  @ApiProperty({
    enum: PaymentStatus,
    required: false,
    example: PaymentStatus.COMPLETED,
  })
  paymentStatus?: PaymentStatus;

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

  @ApiProperty({ type: Boolean, required: false, example: false })
  isVerified?: boolean;
}
