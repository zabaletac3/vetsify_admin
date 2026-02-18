import { ApiProperty } from '@nestjs/swagger';
import { CriterionType, EvaluationConstants } from '@shared/enum/evaluation.enum';

export class CreateEvaluationCriterionDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Name of the evaluation criterion',
  })
  name: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Detailed description of what the criterion evaluates',
  })
  description: string;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: 1,
    maximum: 100,
    description: 'Weight percentage of the criterion in the total evaluation',
  })
  weight: number;

  @ApiProperty({
    type: String,
    required: true,
    enum: CriterionType,
    description: 'Type of criterion (rating, boolean, options, text)',
  })
  type: CriterionType;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Options for multiple choice questions',
  })
  options?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    default: true,
    description: 'Indicates if the criterion is mandatory',
  })
  required?: boolean;

  @ApiProperty({
    type: Number,
    required: false,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MIN_SCORE,
    description: 'Minimum allowed score',
  })
  minValue?: number;

  @ApiProperty({
    type: Number,
    required: false,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MAX_SCORE,
    description: 'Maximum allowed score',
  })
  maxValue?: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Instructions for evaluating this criterion',
  })
  instructions?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Category tags for grouping criteria',
  })
  category?: string[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'Company ID that owns this criterion',
  })
  companyId?: string;
}

export class UpdateEvaluationCriterionDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated name of the evaluation criterion',
  })
  name?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated detailed description',
  })
  description?: string;

  @ApiProperty({
    type: Number,
    required: false,
    minimum: 1,
    maximum: 100,
    description: 'Updated weight percentage',
  })
  weight?: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: CriterionType,
    description: 'Updated type of criterion',
  })
  type?: CriterionType;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Updated options for multiple choice',
  })
  options?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Updated mandatory status',
  })
  required?: boolean;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated instructions',
  })
  instructions?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Updated category tags',
  })
  category?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Updated active status',
  })
  isActive?: boolean;
}
