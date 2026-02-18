import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import {
  BankAccount,
  BankAccountType,
  ContactStatus,
  DeclarantStatus,
  PersonType,
  SupplierStatus,
  TaxRegime,
  TypeIdentification,
  TypePayment,
  TypeSupplier,
} from '@shared/enum/supplier.enum';
import mongoose, { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { PaymentMethod } from '@shared/enum/quotations.enum';

import { Company } from '../company.schema';

import { AuditLogs } from './supplier-audit-log.schema';
import { BankInformation } from './supplier-bank-information.schema';
import { Branch } from './supplier-branch.schema';
import { ContactInformation } from './supplier-contact-information.schema';
import { Documents } from './supplier-document.schema';

export type SupplierDocument = HydratedDocument<Supplier>;

@Schema({ timestamps: true, collection: 'suppliers' })
export class Supplier {
  // ─── Identidad ─────────────────────────────────────────────────────────────

  @Prop({ type: String, required: false })
  serial: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ enum: TypeIdentification, required: false })
  @Prop({ type: String, required: false, enum: TypeIdentification })
  typeIdentification: TypeIdentification;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true, unique: true })
  identificationNumber: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  verificationDigit?: string;

  @ApiProperty({ enum: TypeSupplier, required: false })
  @Prop({ type: String, required: false, enum: TypeSupplier })
  typeSupplier: TypeSupplier;

  // ─── Ubicación ─────────────────────────────────────────────────────────────

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  address?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  city?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  municipality?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  department?: string;

  // ─── Contacto ──────────────────────────────────────────────────────────────

  @ApiProperty({ type: [ContactInformation], required: false })
  @Prop({ type: [ContactInformation], required: true, default: [] })
  contactInformation: ContactInformation[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  contactPerson?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  contactPhone?: string;

  @Prop({ type: String, required: false })
  email?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  website: string;

  // ─── Perfil fiscal ─────────────────────────────────────────────────────────
  // Campos requeridos por el motor de retenciones (WithholdingProcessor).
  // Se populan automáticamente desde el RUT vía RutExtractionService.

  @ApiProperty({ enum: PersonType, required: false })
  @Prop({ type: String, required: false, enum: PersonType })
  personType?: PersonType;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  ciiuCode?: string;

  @ApiProperty({ enum: TaxRegime, required: false })
  @Prop({ type: String, required: false, enum: TaxRegime, default: TaxRegime.ORDINARY })
  taxRegime?: TaxRegime;

  @ApiProperty({ enum: DeclarantStatus, required: false })
  @Prop({ type: String, required: false, enum: DeclarantStatus, default: DeclarantStatus.UNKNOWN })
  declarantStatus?: DeclarantStatus;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isSelfRetainer?: boolean;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isLargeContributor?: boolean;

  // true si está exento de retención (ej: régimen simple)
  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  isRetentionExempt?: boolean;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  certificateRUT?: string;

  @ApiProperty({
    required: false,
    type: 'array',
    items: {
      type: 'object',
      properties: { code: { type: 'string' }, name: { type: 'string' } },
      required: ['code'],
    },
  })
  @Prop({
    type: [{ code: { type: String }, name: { type: String } }],
    required: false,
    default: [],
  })
  taxResponsibilities?: { code: string; name?: string }[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  rutStatus?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  rutRegistrationDate?: string;

  @ApiProperty({
    required: false,
    type: 'object',
    properties: {
      code: { type: 'string' },
      name: { type: 'string' },
      startDate: { type: 'string' },
    },
  })
  @Prop({
    type: {
      code: { type: String },
      name: { type: String },
      startDate: { type: String },
    },
    required: false,
    _id: false,
  })
  primaryActivity?: { code: string; name?: string; startDate?: string };

  // ─── Clasificación comercial ────────────────────────────────────────────────

  @ApiProperty({ enum: SupplierStatus, required: false, default: SupplierStatus.IN_REVIEW })
  @Prop({ type: String, enum: SupplierStatus, required: false, default: SupplierStatus.IN_REVIEW })
  state: SupplierStatus;

  @ApiProperty({ enum: ContactStatus, required: false, default: ContactStatus.ACTIVE })
  @Prop({ type: String, enum: ContactStatus, required: false, default: ContactStatus.ACTIVE })
  contactStatus: ContactStatus;

  @Prop({ type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SupplierCategory' }], default: [] })
  category: mongoose.Types.ObjectId[];

  // ─── Relación comercial ─────────────────────────────────────────────────────

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  contractId: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  expirationRelationDate: Date;

  @ApiProperty({ enum: TypePayment, required: false })
  @Prop({ type: String, required: false, enum: TypePayment })
  typePayment: TypePayment;

  @ApiProperty({ enum: PaymentMethod, required: false })
  @Prop({ type: String, required: false, enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  paymentQuota: string;

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  creditDays: number;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  creditQuota: boolean;

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  creditQuotaAmount: number;

  @ApiProperty({ type: Number, required: false, default: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  balance: number;

  // ─── Información bancaria ───────────────────────────────────────────────────

  @ApiProperty({ type: [BankInformation], required: false })
  @Prop({ type: [BankInformation], required: false, default: [] })
  bankInformation: BankInformation[];

  // TODO: eliminar cuando todos los registros migren a bankInformation[]
  @ApiProperty({ enum: BankAccount, required: false })
  @Prop({ type: String, enum: BankAccount, required: false })
  bankAccount?: BankAccount;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  bankNumber?: string;

  @ApiProperty({ enum: BankAccountType, required: false })
  @Prop({ type: String, enum: BankAccountType, required: false })
  bankAccountType?: BankAccountType;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  certificateBank?: string;

  // ─── Documentos y auditoría ─────────────────────────────────────────────────

  @ApiProperty({ type: [Documents], required: false })
  @Prop({ type: [Documents], required: false, default: [] })
  documents: Documents[];

  @ApiProperty({ type: [AuditLogs], required: false })
  @Prop({ type: [AuditLogs], required: false, default: [] })
  auditLogs: AuditLogs[];

  @ApiProperty({ type: [Branch], required: false })
  @Prop({ type: [Branch], required: false, default: [] })
  branches: Branch[];

  // ─── Evaluación ────────────────────────────────────────────────────────────

  @Prop({ type: Number, default: 0 })
  averageRating: number;

  @Prop({ type: Number, default: 0 })
  totalEvaluations: number;

  @Prop({ type: Number, default: 0 })
  weightedAverageScore: number;

  @Prop({ type: Date, required: false })
  lastEvaluatedAt?: Date;

  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Evaluation', default: [] })
  evaluationIds: Types.ObjectId[];

  // ─── Sistema ────────────────────────────────────────────────────────────────

  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const SupplierSchema = SchemaFactory.createForClass(Supplier);
export const AuditLogsSchema = SchemaFactory.createForClass(AuditLogs);
export const DocumentsSchema = SchemaFactory.createForClass(Documents);

SupplierSchema.index(
  { 'contactInformation.email': 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);
SupplierSchema.index({ contactStatus: 1 });
SupplierSchema.index({ identificationNumber: 1 }, { unique: true });

SupplierSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `SP-${suffix}${random}`;
  }
  next();
});
