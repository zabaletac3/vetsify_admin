import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import {
  RetentionTaxType,
  TaxpayerCategory,
  DeclarantStatus,
  RateUnit,
  SpecialRateType,
} from '../enums/withholding.enum';

// ============================================================
// SUB-SCHEMAS
// ============================================================

@Schema({ _id: false })
export class WithholdingMinimumBase {
  @Prop({ required: true, min: 0 })
  uvt: number;

  @Prop({ required: true, min: 0 })
  value: number;
}

export const MinimumBaseSchema = SchemaFactory.createForClass(WithholdingMinimumBase);

@Schema({ _id: false })
export class WithholdingApplicableRate {
  @Prop({ required: true, enum: DeclarantStatus })
  declarantStatus: DeclarantStatus;

  @Prop({ required: true, min: 0, max: 100 })
  rate: number;

  @Prop({
    required: true,
    enum: SpecialRateType,
    default: SpecialRateType.FLAT,
  })
  specialRateType: SpecialRateType;

  @Prop({ trim: true })
  condition: string;
}

export const ApplicableRateSchema = SchemaFactory.createForClass(WithholdingApplicableRate);

// ============================================================
// MAIN SCHEMA: WithholdingTaxConcept (Concepto de Retención en la Fuente)
// ============================================================

export type WithholdingTaxConceptDocument = HydratedDocument<WithholdingTaxConcept>;

@Schema({
  collection: 'withholding_tax_concepts',
  timestamps: true,
})
export class WithholdingTaxConcept {
  // --- Identification ---

  @Prop({ required: true, trim: true, uppercase: true })
  code: string;

  @Prop({ required: true, trim: true })
  name: string; // Spanish — display name

  @Prop({ trim: true })
  description: string; // Spanish — detailed description

  // --- Classification ---

  @Prop({ required: true, enum: RetentionTaxType })
  taxType: RetentionTaxType;

  @Prop({ required: true, enum: TaxpayerCategory, default: TaxpayerCategory.BOTH })
  appliesTo: TaxpayerCategory;

  @Prop({ required: true, enum: RateUnit, default: RateUnit.PERCENTAGE })
  rateUnit: RateUnit;

  // --- Minimum base ---

  @Prop({ type: MinimumBaseSchema, required: true })
  minimumBase: WithholdingMinimumBase;

  // --- Rates ---

  @Prop({ type: [ApplicableRateSchema], required: true })
  rates: WithholdingApplicableRate[];

  // --- Legal references ---

  @Prop({ trim: true })
  legalArticle: string; // e.g. 'Art. 392 ET'

  @Prop({ trim: true })
  decree: string; // e.g. 'Decreto 0572 de 2025'

  // --- Validity ---

  @Prop({ required: true })
  taxYear: number;

  @Prop({ required: true })
  uvtValue: number; // UVT value for the tax year

  @Prop({ type: Date })
  validFrom: Date;

  @Prop({ type: Date })
  validUntil: Date; // null = currently active

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: [String] })
  exceptions: string[];

  @Prop({ trim: true })
  notes: string;

  // --- DIAN Exogena Reporting ---

  @Prop({ trim: true, uppercase: true })
  exogenaConceptCode: string; // e.g. '5002', '5004', '5007' for Formato 1001

  @Prop({ type: [String] })
  suggestedCiiuCodes: string[]; // Optional: Common CIIU codes for this concept
}

export const WithholdingTaxConceptSchema = SchemaFactory.createForClass(WithholdingTaxConcept);

// --- Indexes ---
WithholdingTaxConceptSchema.index({ code: 1, taxYear: 1 }, { unique: true });
WithholdingTaxConceptSchema.index({ taxType: 1, isActive: 1 });
WithholdingTaxConceptSchema.index({ taxYear: 1, isActive: 1 });
