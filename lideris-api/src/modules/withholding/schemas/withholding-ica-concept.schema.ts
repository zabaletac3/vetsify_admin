import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

import { IcaSector, RateUnit } from '../enums/withholding.enum';

// ============================================================
// SCHEMA: IcaRetentionConcept (Concepto de ReteICA)
// ============================================================

export type WithholdingIcaConceptDocument = HydratedDocument<WithholdingIcaConcept>;

@Schema({
  collection: 'withholding_ica_concepts',
  timestamps: true,
})
export class WithholdingIcaConcept {
  // --- Identification ---

  @Prop({ required: true, trim: true, uppercase: true })
  activityCode: string; // '101', '201', '301', etc.

  @Prop({ required: true, trim: true })
  name: string; // Spanish — activity name

  @Prop({ trim: true })
  description: string; // Spanish — detailed description

  // --- Classification ---

  @Prop({ required: true, enum: IcaSector })
  sector: IcaSector;

  @Prop({ required: true, enum: RateUnit, default: RateUnit.PER_MIL })
  rateUnit: RateUnit; // ICA is always PER_MIL

  // --- Rate ---

  @Prop({ required: true, min: 0 })
  ratePerMil: number; // e.g. 10 = 10‰ = 1%

  // --- Location ---

  @Prop({ required: true, trim: true })
  municipality: string; // 'Barranquilla', 'Bogotá', etc.

  @Prop({ trim: true })
  department: string; // 'Atlántico', 'Cundinamarca', etc.

  // --- Validity ---

  @Prop({ required: true })
  taxYear: number;

  @Prop({ type: Date })
  validFrom: Date;

  @Prop({ type: Date })
  validUntil: Date;

  @Prop({ default: true })
  isActive: boolean;

  // --- Legal reference ---

  @Prop({ trim: true })
  legalBasis: string; // Acuerdo municipal, etc.

  @Prop({ trim: true })
  notes: string;

  // --- CIIU Mapping ---

  @Prop({ type: [String], index: true })
  ciiuCodes: string[]; // CIIU Rev. 4 codes that map to this district activity code
}

export const IcaRetentionConceptSchema = SchemaFactory.createForClass(WithholdingIcaConcept);

// --- Indexes ---
IcaRetentionConceptSchema.index({ activityCode: 1, municipio: 1, taxYear: 1 }, { unique: true });
IcaRetentionConceptSchema.index({ sector: 1, isActive: 1 });
IcaRetentionConceptSchema.index({ municipio: 1, taxYear: 1, isActive: 1 });
