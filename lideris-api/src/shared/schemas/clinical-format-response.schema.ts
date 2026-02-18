import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { SignatureRule } from './clinical-format-common.schema';
import { ClinicalFormat } from './clinical-format.schema';

export type ClinicalFormatResponseDocument = HydratedDocument<ClinicalFormatResponse>;

/**
 * Main schema for clinical history formats
 */
@Schema({
  timestamps: true,
  collection: 'clinical_formats_response',
})
export class ClinicalFormatResponse {
  /**
   * INFORMATION OF THE PATIENT
   */
  @ApiProperty({ example: '1234567890' })
  @Prop({ type: String, required: true })
  eventNumber: string;

  @ApiProperty({ example: 'John Doe' })
  @Prop({ type: String, required: true })
  fullName: string;

  @ApiProperty({ example: 'CC' })
  @Prop({ type: String, required: true })
  documentType: string;

  @ApiProperty({ example: '1234567890' })
  @Prop({ type: String, required: true })
  documentNumber: string;

  @ApiProperty({ example: '1234567890' })
  @Prop({ type: String, required: false })
  admissionNumber?: string;

  @ApiProperty({ enum: ['U', 'H'], example: 'U' })
  @Prop({ type: String, enum: ['U', 'H'], required: false })
  admissionType?: string;

  /**
   * INFORMATION OF THE CLINICAL FORMAT
   */
  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: ClinicalFormat.name, required: true })
  formatId: Types.ObjectId;

  @ApiProperty({ example: 'FEF-087' })
  @Prop({ type: String, required: true, index: true })
  code: string;

  @ApiProperty({ example: 'Nursing Procedures Consent' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ example: 'Clinical format description' })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: String, description: 'Format category' })
  @Prop({
    type: String,
    required: true,
    index: true,
  })
  category: string;

  @ApiProperty({ type: String, description: 'Clinical area' })
  @Prop({ type: String, required: true, index: true })
  area: string;

  // Version control
  @ApiProperty({ required: false, example: 1 })
  @Prop({ type: Number, required: false, default: 1 })
  schemaVersion?: number;

  @ApiProperty({ example: 1 })
  @Prop({ type: Number, required: true, default: 1, index: true })
  version: number;

  // Plain text of the format (for searches and reference)
  @ApiProperty({ example: 'PERSONAL DATA\nPatient full name: ...' })
  @Prop({ type: String, required: false })
  plainText?: string;

  // Form structure
  @ApiProperty({ type: [SignatureRule] })
  @Prop({ type: [SignatureRule], default: [] })
  signatures: SignatureRule[];

  /*
   * FORMAT RESPONSE
   */
  @ApiProperty({
    type: [Object],
    example: [{ key: 'patient_name', value: 'John Doe' }],
  })
  @Prop({ type: [{ key: String, value: String }], default: [] })
  response: { key: string; value: string }[];

  @ApiProperty({ type: String, description: 'Created by', example: 'JHOND' })
  @Prop({ type: String, required: true })
  createdByUser: string;
}

export const ClinicalFormatResponseSchema = SchemaFactory.createForClass(ClinicalFormatResponse);
