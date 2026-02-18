import { ApiProperty } from '@nestjs/swagger';
import {
  ClinicalFormatCategory,
  ClinicalArea,
  ClinicalFormatStatus,
  SourceEntity,
  SignatureRole,
} from '@shared/enum/clinical-format.enum';

export class CreateClinicalFormatDto {
  @ApiProperty({
    example: 'FEF-087',
    description: 'Unique format code',
  })
  code: string;

  @ApiProperty({
    example: 'Nursing Procedures Consent',
    description: 'Format name',
  })
  name: string;

  @ApiProperty({
    example: 'Format for informed consent of nursing procedures',
    description: 'Format description',
    required: false,
  })
  description?: string;

  @ApiProperty({
    enum: ClinicalFormatCategory,
    description: 'Format category',
  })
  category: ClinicalFormatCategory;

  @ApiProperty({
    enum: ClinicalArea,
    description: 'Clinical area of the format',
  })
  area: ClinicalArea;

  @ApiProperty({
    example: 'PERSONAL DATA\nPatient full name: ...',
    description: 'Plain text of the format with formatting',
    required: false,
  })
  plainText?: string;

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
    description: 'Dynamic parameters of the format',
    required: false,
  })
  params?: Array<{
    fromEntity: SourceEntity;
    name: string;
    description?: string;
    required?: boolean;
  }>;

  @ApiProperty({
    type: [String],
    enum: [...Object.values(SignatureRole)],
    description: 'Roles that must sign the format',
    required: false,
  })
  mustSign?: string[];

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        role: {
          enum: [...Object.values(SignatureRole)],
        },
        label: { type: 'string' },
        required: { type: 'boolean' },
        count: { type: 'number' },
      },
    },
    description: 'Signature rules of the format',
    required: false,
  })
  signatures?: Array<{
    role: SignatureRole;
    key: string;
    keyName?: string;
    keyDocument?: string;
    label: string;
    required?: boolean;
    count?: number;
  }>;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        key: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        gridColumns: { type: 'number' },
        collapsible: { type: 'boolean' },
        fields: { type: 'array' },
      },
    },
    description: 'Format sections',
    required: false,
  })
  sections?: Array<{
    key: string;
    title: string;
    description?: string;
    gridColumns?: number;
    collapsible?: boolean;
    fields?: any[];
  }>;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        key: { type: 'string' },
        format: { enum: ['markdown', 'html', 'text'] },
        body: { type: 'string' },
      },
    },
    description: 'Text blocks of the format',
    required: false,
  })
  textBlocks?: Array<{
    key: string;
    format: 'markdown' | 'html' | 'text';
    body: string;
  }>;

  @ApiProperty({
    type: 'object',
    description: 'Format layout configuration',
    required: false,
  })
  layout?: {
    logoUrl?: string;
    showPageNumbers?: boolean;
    pageOrientation?: 'portrait' | 'landscape';
    pageSize?: 'A4' | 'LETTER' | 'LEGAL';
    margins?: { top: number; right: number; bottom: number; left: number };
    watermark?: string | null;
    theme?: string;
  };

  @ApiProperty({
    type: 'object',
    description: 'Legal metadata of the format',
    required: false,
  })
  legal?: {
    lawRefs?: string[];
    consentType?: string;
    retentionYears?: number;
    requiresWitnessWhen?: { field: string; eq?: any };
    allowsWithdrawal?: boolean;
    withdrawalNotes?: string;
  };

  @ApiProperty({
    enum: ClinicalFormatStatus,
    description: 'Format status',
    required: false,
    default: ClinicalFormatStatus.DRAFT,
  })
  status?: ClinicalFormatStatus;

  @ApiProperty({
    description: 'If the format is active',
    required: false,
    default: true,
  })
  isActive?: boolean;

  @ApiProperty({
    description: 'Effective start date',
    required: false,
  })
  effectiveFrom?: string;

  @ApiProperty({
    description: 'Effective end date',
    required: false,
  })
  effectiveTo?: string;

  @ApiProperty({
    type: [String],
    description: 'Tags for categorization',
    required: false,
  })
  tags?: string[];
}
