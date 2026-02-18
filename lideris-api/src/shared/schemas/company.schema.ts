import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { BankAccount, BankAccountType } from '@shared/enum/supplier.enum';

import { Apps } from './apps.schema';
import { Parents } from './parents.schema';

@Schema({ _id: false })
export class BankAccountInfo {
  @ApiProperty({ enum: BankAccount, required: true })
  @Prop({ type: String, enum: BankAccount, required: true })
  bankAccount: BankAccount;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  bankNumber: string;

  @ApiProperty({ enum: BankAccountType, required: true })
  @Prop({ type: String, enum: BankAccountType, required: true })
  bankAccountType: BankAccountType;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  certificateBank?: string;
}

export type CompanyDocument = HydratedDocument<Company>;

@Schema({
  timestamps: true,
  collection: 'companies',
})
export class Company {
  @ApiProperty({ type: String, required: true, example: 'Bit SAS' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: true;

  @ApiProperty({
    type: String,
    required: false,
    example: 'http://localhost:3000/logo.png',
  })
  @Prop({ type: String, required: false })
  logo?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'http://localhost:3000/logo.png',
  })
  @Prop({ type: String, required: false })
  secondaryLogo?: string;

  @ApiProperty({ type: String, required: false, example: '1234567890' })
  @Prop({ type: String, required: false })
  nit?: string;

  @ApiProperty({ type: String, required: false, example: 'BARRANQUILLA-COLOMBIA' })
  @Prop({ type: String, required: false })
  city?: string;

  @ApiProperty({ type: String, required: false, example: '3595919 - 3592326' })
  @Prop({ type: String, required: false })
  phone?: string;

  @ApiProperty({ type: String, required: false, example: 'CARRERA 43 No. 82 91' })
  @Prop({ type: String, required: false })
  address?: string;

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    isArray: true,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Department', required: false, default: [] })
  departments?: Types.ObjectId[];

  @ApiProperty({ type: [SchemaTypes.ObjectId], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Apps.name, required: false, default: [] })
  apps?: Types.ObjectId[];

  @ApiProperty({ type: [SchemaTypes.ObjectId], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Parents.name, required: false, default: [] })
  parents?: Types.ObjectId[];

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: false })
  parentCompany?: Types.ObjectId;

  @ApiProperty({ type: [BankAccountInfo], required: false })
  @Prop({ type: [BankAccountInfo], required: false, default: [] })
  bankAccounts?: BankAccountInfo[];

  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const CompanySchema = SchemaFactory.createForClass(Company);

CompanySchema.index({ name: 1 }, { unique: true });
CompanySchema.path('bankAccounts').validate(function (bankAccounts: BankAccountInfo[]) {
  if (!bankAccounts || bankAccounts.length === 0) return true;

  const bankNumbers = bankAccounts.map((acc) => acc.bankNumber);
  const uniqueBankNumbers = new Set(bankNumbers);

  return bankNumbers.length === uniqueBankNumbers.size;
}, 'DUPLICATE_BANK_NUMBERS');
