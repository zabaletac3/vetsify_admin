import { ApiProperty } from '@nestjs/swagger';
import { SignatureRule } from '@shared/schemas/clinical-format-common.schema';
import { SchemaTypes, Types } from 'mongoose';

export class CreateClinicalFormatResponseDto {
  /**
   * INFORMATION OF THE PATIENT
   */
  @ApiProperty({ example: '1234567890' })
  eventNumber: string;

  @ApiProperty({ example: 'John Doe' })
  fullName: string;

  @ApiProperty({ example: 'CC' })
  documentType: string;

  @ApiProperty({ example: '1234567890' })
  documentNumber: string;

  @ApiProperty({ example: '1234567890' })
  admissionNumber?: string;

  @ApiProperty({ enum: ['U', 'H'], example: 'U' })
  admissionType?: string;

  /**
   * INFORMATION OF THE CLINICAL FORMAT
   */
  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  formatId: Types.ObjectId;

  @ApiProperty({ example: 'FEF-087' })
  code: string;

  @ApiProperty({ example: 'Nursing Procedures Consent' })
  name: string;

  @ApiProperty({ example: 'Clinical format description' })
  description?: string;

  @ApiProperty({ type: String, description: 'Format category' })
  category: string;

  @ApiProperty({ type: String, description: 'Clinical area' })
  area: string;

  // Version control
  @ApiProperty({ required: false, example: 1 })
  schemaVersion?: number;

  @ApiProperty({ example: 1 })
  version: number;

  // Plain text of the format (for searches and reference)
  @ApiProperty({ example: 'PERSONAL DATA\nPatient full name: ...' })
  plainText?: string;

  // Form structure
  @ApiProperty({ type: [SignatureRule] })
  signatures: SignatureRule[];

  /*
   * FORMAT RESPONSE
   */
  @ApiProperty({
    type: [Object],
    example: [{ key_field: 'patient_name', value_field: 'John Doe' }],
  })
  response: { key: string; value: string }[];

  @ApiProperty({ type: String, description: 'Created by', example: 'JHOND' })
  createdByUser: string;
}
