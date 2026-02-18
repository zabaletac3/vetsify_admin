import { ApiProperty } from '@nestjs/swagger';
import { EvaluatableEntityType, EvaluationTemplateType } from '@shared/enum/evaluation.enum';

import { CreateEvaluationCriterionDto } from './evaluation-criteria.dto';

export class CreateEvaluationTemplateDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Descriptive name of the template',
  })
  name: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Detailed description of the template purpose',
  })
  description: string;

  @ApiProperty({
    type: String,
    required: true,
    enum: EvaluatableEntityType,
    description: 'Entity type to which this template applies',
  })
  applicableEntityType: EvaluatableEntityType;

  @ApiProperty({
    type: [CreateEvaluationCriterionDto],
    required: true,
    description: 'Evaluation criteria included in the template',
  })
  criteria: CreateEvaluationCriterionDto[];

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the user creating the template',
  })
  createdBy: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the company',
  })
  companyId: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    default: true,
    description: 'Indicates if the template is active for use',
  })
  isActive?: boolean;

  @ApiProperty({
    type: Number,
    required: false,
    default: 100,
    description: 'Total weight sum of all criteria (should be 100)',
  })
  totalWeight?: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationTemplateType,
    default: EvaluationTemplateType.CUSTOM,
    description: 'Template type',
  })
  type?: EvaluationTemplateType;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Tags for classification and search',
  })
  tags?: string[];
}

export class UpdateEvaluationTemplateDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated name of the template',
  })
  name?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated description',
  })
  description?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Updated evaluation criteria IDs',
  })
  criteria?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Updated active status',
  })
  isActive?: boolean;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated template version',
  })
  version?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Updated tags',
  })
  tags?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Reason for the update',
  })
  updateReason?: string;
}
