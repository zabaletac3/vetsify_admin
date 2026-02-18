import { ApiProperty } from '@nestjs/swagger';
import {
  BankAccount,
  BankAccountType,
  ContactStatus,
  SupplierStatus,
  TypeIdentification,
  TypeSupplier,
} from '@shared/enum/supplier.enum';
import { Types } from 'mongoose';
import { PaymentMethod, PaymentType } from '@shared/enum/quotations.enum';
import { ContactInformation } from '@shared/schemas/supplier/supplier-contact-information.schema';
import { BankInformation } from '@shared/schemas/supplier/supplier-bank-information.schema';

import { BranchDto } from './branch-supplier-dto';
import { AuditLogDto } from './audit-log-supplier-dto';
import { CreateSupplierDocumentDto } from './create-document-supplier-dto';

export class CreateSupplierDto {
  serial?: string;

  @ApiProperty({ required: true, example: 'John Doe' })
  name: string;

  @ApiProperty({ enum: TypeSupplier, required: false, example: TypeSupplier.NATURAL_PERSON })
  typeSupplier?: TypeSupplier;

  @ApiProperty({ enum: TypeIdentification, required: false, example: TypeIdentification.CC })
  typeIdentification?: TypeIdentification;

  @ApiProperty({ required: false, example: '1234567890' })
  identificationNumber?: string;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  companyId?: Types.ObjectId;

  @ApiProperty({ required: true, example: 'New York' })
  city?: string;

  @ApiProperty({ required: false })
  contactPerson?: string;

  // @ApiProperty({ required: true })
  address?: string;

  @ApiProperty({
    required: true,
    example: [
      {
        area: 'John Doe',
        city: 'New York',
        address: '123 Main St',
        email: 'john.doe@example.com',
        phone: '1234567890',
        extension: '004',
        isPrimary: true,
      },
    ],
  })
  contactInformation: ContactInformation[];

  // @ApiProperty({ required: false })
  contactPhone?: string;

  @ApiProperty({ required: false, example: 'https://www.example.com' })
  website?: string;

  @ApiProperty({
    required: false,
    example: [
      {
        bankAccount: '1234567890',
        bankAccountType: BankAccountType.CHECKING,
        bankNumber: '1234567890',
        certificateBank: 'https://www.example.com',
      },
    ],
  })
  bankInformation?: BankInformation[];

  @ApiProperty({ enum: BankAccount, required: false, example: BankAccount.BANCO_DAVIVIENDA })
  bankAccount?: string;

  @ApiProperty({ required: false, example: '1234567890' })
  bankNumber?: string;

  @ApiProperty({ enum: BankAccountType, required: false, example: BankAccountType.CHECKING })
  bankAccountType?: BankAccountType;

  @ApiProperty({ type: String, required: false, example: 'https://www.example.com' })
  certificateBank?: string;

  @ApiProperty({ required: false })
  expirationRelationDate?: Date;

  @ApiProperty({ required: false })
  contractId?: string;

  @ApiProperty({ enum: ContactStatus, required: false, default: ContactStatus.ACTIVE })
  contactStatus?: ContactStatus;

  @ApiProperty({ enum: PaymentMethod, required: false, default: PaymentMethod.CASH })
  paymentMethod?: PaymentMethod;

  @ApiProperty({ enum: PaymentType, required: false, default: PaymentType.CASH })
  typePayment?: PaymentType;

  @ApiProperty({ required: false, default: 0, example: 0 })
  creditDays?: number;

  @ApiProperty({ required: false, default: 0, example: 0 })
  balance?: number;

  @ApiProperty({ enum: SupplierStatus, required: false, default: SupplierStatus.IN_REVIEW })
  state?: SupplierStatus;

  @ApiProperty({ type: [AuditLogDto], required: false })
  auditLogs?: AuditLogDto[];

  @ApiProperty({ type: [CreateSupplierDocumentDto], required: false })
  documents?: CreateSupplierDocumentDto[];

  @ApiProperty({ type: [BranchDto], required: false })
  branches?: BranchDto[];

  @ApiProperty({ type: String, required: false, example: '1' })
  paymentQuota?: string;

  @ApiProperty({ type: [String], required: false })
  category?: string[];

  @ApiProperty({ type: Boolean, required: false, example: false })
  creditQuota?: boolean;

  @ApiProperty({ type: Number, required: false, example: 0 })
  creditQuotaAmount?: number;

  @ApiProperty({ type: String, required: false, example: 'https://www.example.com' })
  certificateRUT?: string;

  @ApiProperty({ type: String, required: false, example: '1' })
  verificationDigit?: string;
}
