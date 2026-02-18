import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  ClinicalFormatCategory,
  ClinicalArea,
  ClinicalFormatStatus,
  ChangeType,
  SourceEntity,
  SignatureRole,
} from '@shared/enum/clinical-format.enum';

import {
  LayoutHints,
  LayoutHintsSchema,
  SectionDef,
  SectionDefSchema,
  SignatureRule,
  SignatureRuleSchema,
  TextBlock,
  TextBlockSchema,
} from './clinical-format-common.schema';

export type ClinicalFormatDocument = HydratedDocument<ClinicalFormat>;

/**
 * Format change history
 */
@Schema({ _id: false, versionKey: false })
export class FormatChange {
  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  changedAt: Date;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  changedBy: string; // User ID

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  changedByName: string; // User name for display

  @ApiProperty({ enum: ChangeType, required: true })
  @Prop({ enum: ChangeType, required: true })
  changeType: ChangeType;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ required: false })
  @Prop({ required: false })
  previousVersion?: number;

  @ApiProperty({ required: false })
  @Prop({ required: false })
  newVersion?: number;

  @ApiProperty({ required: false })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  changes?: Record<string, any>;
}
export const FormatChangeSchema = SchemaFactory.createForClass(FormatChange);

/**
 * Main schema for clinical history formats
 */
@Schema({
  timestamps: true,
  collection: 'clinical_formats',
})
export class ClinicalFormat {
  @ApiProperty({ example: 'FEF-087' })
  @Prop({ type: String, required: true, index: true })
  code: string;

  @ApiProperty({ example: 'Nursing Procedures Consent' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ example: 'Clinical format description' })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ enum: ClinicalFormatCategory, description: 'Format category' })
  @Prop({
    type: String,
    enum: ClinicalFormatCategory,
    required: true,
    index: true,
  })
  category: ClinicalFormatCategory;

  @ApiProperty({ enum: ClinicalArea, description: 'Clinical area' })
  @Prop({ type: String, enum: ClinicalArea, required: true, index: true })
  area: ClinicalArea;

  @ApiProperty({ example: 1 })
  @Prop({ type: Number, required: true, default: 1, index: true })
  version: number;

  @ApiProperty({
    enum: ClinicalFormatStatus,
    default: ClinicalFormatStatus.DRAFT,
  })
  @Prop({
    type: String,
    enum: ClinicalFormatStatus,
    default: ClinicalFormatStatus.DRAFT,
    index: true,
  })
  status: ClinicalFormatStatus;

  @ApiProperty({ default: true })
  @Prop({ type: Boolean, default: true, index: true })
  isActive: boolean;

  @ApiProperty({ required: false })
  @Prop({ type: Date, required: false })
  effectiveFrom?: Date;

  @ApiProperty({ required: false })
  @Prop({ type: Date, required: false })
  effectiveTo?: Date;

  // Plain text of the format (for searches and reference)
  @ApiProperty({ example: 'PERSONAL DATA\nPatient full name: ...' })
  @Prop({ type: String, required: false })
  plainText?: string;

  // Dynamic parameters of the format
  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        fromEntity: {
          enum: [...Object.values(SourceEntity)],
        },
        name: { type: 'string' },
        description: { type: 'string' },
        required: { type: 'boolean' },
      },
    },
    required: false,
  })
  @Prop({
    type: [
      {
        fromEntity: {
          type: String,
          enum: SourceEntity,
        },
        name: { type: String, required: true },
        description: { type: String },
        required: { type: Boolean, default: false },
      },
    ],
    default: [],
  })
  params: Array<{
    fromEntity: SourceEntity;
    name: string;
    description?: string;
    required?: boolean;
  }>;

  // Roles that must sign
  @ApiProperty({
    type: [String],
    enum: [...Object.values(SignatureRole)],
  })
  @Prop({
    type: [String],
    enum: [...Object.values(SignatureRole)],
    default: [],
  })
  mustSign: string[];

  // Signatures performed
  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        userType: {
          enum: [...Object.values(SignatureRole)],
        },
        userId: { type: 'string' },
        userName: { type: 'string' },
        urlSignature: { type: 'string' },
        signedAt: { type: 'string', format: 'date-time' },
      },
    },
    required: false,
  })
  @Prop({
    type: [
      {
        userType: {
          type: String,
          enum: SignatureRole,
        },
        userId: { type: String, required: true },
        userName: { type: String, required: true },
        urlSignature: { type: String, required: true },
        signedAt: { type: Date, required: true },
      },
    ],
    default: [],
  })
  signatureBy: Array<{
    userType: SignatureRole;
    userId: string;
    userName: string;
    urlSignature: string;
    signedAt: Date;
  }>;

  // Form structure
  @ApiProperty({ type: [SignatureRule] })
  @Prop({ type: [SignatureRuleSchema], default: [] })
  signatures: SignatureRule[];

  @ApiProperty({ type: [SectionDef] })
  @Prop({ type: [SectionDefSchema], default: [] })
  sections: SectionDef[];

  @ApiProperty({ type: [TextBlock] })
  @Prop({ type: [TextBlockSchema], default: [] })
  textBlocks: TextBlock[];

  @ApiProperty({ type: LayoutHints, required: false })
  @Prop({ type: LayoutHintsSchema, required: false })
  layout?: LayoutHints;

  // Legal metadata
  @ApiProperty({
    required: false,
    example: {
      lawRefs: ['Ley 911 de 2004'],
      consentType: 'GENERAL',
      retentionYears: 15,
      requiresWitnessWhen: { field: 'consentimiento.resultado', eq: 'REFUSED' },
    },
  })
  @Prop({ type: Object, required: false })
  legal?: {
    lawRefs?: string[];
    consentType?: string;
    retentionYears?: number;
    requiresWitnessWhen?: { field: string; eq?: any };
    allowsWithdrawal?: boolean;
    withdrawalNotes?: string;
  };

  // Change history
  @ApiProperty({ type: [FormatChange] })
  @Prop({ type: [FormatChangeSchema], default: [] })
  changes: FormatChange[];

  // Multi-tenant
  @ApiProperty({ required: false })
  @Prop({ type: Types.ObjectId, required: false, index: true })
  companyId?: Types.ObjectId;

  // Search and taxonomy
  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [String], required: false, index: true })
  tags?: string[];

  // Authorship
  @ApiProperty({ required: false })
  @Prop({ type: Types.ObjectId, required: false })
  createdBy?: Types.ObjectId;

  @ApiProperty({ required: false })
  @Prop({ type: Types.ObjectId, required: false })
  updatedBy?: Types.ObjectId;

  // Version control
  @ApiProperty({ required: false, example: 1 })
  @Prop({ type: Number, required: false, default: 1 })
  schemaVersion?: number;

  @ApiProperty({ required: false, example: 'sha256:abcdef...' })
  @Prop({ type: String, required: false })
  checksum?: string;

  // Soft delete
  @ApiProperty({ required: false })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const ClinicalFormatSchema = SchemaFactory.createForClass(ClinicalFormat);

// Indexes
ClinicalFormatSchema.index({ code: 1, version: -1 }, { unique: true });
ClinicalFormatSchema.index({ companyId: 1, code: 1, version: -1 });
ClinicalFormatSchema.index({
  isActive: 1,
  status: 1,
  area: 1,
  category: 1,
});
ClinicalFormatSchema.index({
  name: 'text',
  code: 'text',
  description: 'text',
  tags: 'text',
});
ClinicalFormatSchema.index({ deletedAt: 1 });
