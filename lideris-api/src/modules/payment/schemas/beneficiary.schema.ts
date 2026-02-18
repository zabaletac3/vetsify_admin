import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Types, SchemaTypes } from 'mongoose';

import { BeneficiaryType, IdentificationType } from '../enums/payment.enum';

import { BankingInfo } from './banking-info.schema';

@Schema({ _id: false })
export class Beneficiary {
  @ApiProperty({ enum: BeneficiaryType, required: true })
  @Prop({ type: String, enum: BeneficiaryType, required: true })
  type: BeneficiaryType;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ enum: IdentificationType, required: true })
  @Prop({ type: String, enum: IdentificationType, required: true })
  identificationType: IdentificationType;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  identificationNumber: string;

  @ApiPropertyOptional({ type: Types.ObjectId })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  referenceId?: Types.ObjectId;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  referenceModel?: string;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  email?: string;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  phone?: string;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  address?: string;

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  city?: string;

  @ApiProperty({ type: BankingInfo, required: true })
  @Prop({ type: BankingInfo, required: true })
  bankingInfo: BankingInfo;

  @ApiProperty({ type: [BankingInfo], required: true })
  @Prop({ type: [BankingInfo], required: true })
  bankingInfoAvailable: BankingInfo[];

  @ApiPropertyOptional({ type: String })
  @Prop({ type: String, required: false })
  verificationDigit?: string;
}
