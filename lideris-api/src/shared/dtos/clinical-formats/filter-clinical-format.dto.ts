import { ApiProperty } from '@nestjs/swagger';
import {
  ClinicalFormatCategory,
  ClinicalArea,
  ClinicalFormatStatus,
} from '@shared/enum/clinical-format.enum';

export class FilterClinicalFormatDto {
  @ApiProperty({
    description: 'Search text in name, code, description or tags',
    required: false,
  })
  text?: string;

  @ApiProperty({
    enum: ClinicalFormatCategory,
    description: 'Filter by format category',
    required: false,
  })
  category?: ClinicalFormatCategory;

  @ApiProperty({
    enum: ClinicalArea,
    description: 'Filter by clinical area',
    required: false,
  })
  area?: ClinicalArea;

  @ApiProperty({
    enum: ClinicalFormatStatus,
    description: 'Filter by format status',
    required: false,
  })
  status?: ClinicalFormatStatus;

  @ApiProperty({
    description: 'Filter by active status',
    required: false,
  })
  isActive?: boolean;

  @ApiProperty({
    description: 'Filter by tags (comma separated)',
    required: false,
  })
  tags?: string;
}

export class FilterClinicalFormatResponseDto {
  @ApiProperty({
    description:
      'Search text in event number, document number, admission number, full name, created by user, format code, name, description, category, area',
    required: false,
  })
  text?: string;

  @ApiProperty({
    description: 'Filter by event number',
    required: false,
  })
  eventNumber?: string;

  @ApiProperty({
    description: 'Filter by document number',
    required: false,
  })
  documentNumber?: string;

  @ApiProperty({
    description: 'Filter by admission number',
    required: false,
  })
  admissionNumber?: string;

  @ApiProperty({
    description: 'Filter by created by user',
    required: false,
  })
  createdByUser?: string;
}
