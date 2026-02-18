import { ApiProperty } from '@nestjs/swagger';
import {
  EvaluatableEntityType,
  EvaluationType,
  EvaluationConstants,
} from '@shared/enum/evaluation.enum';
import { EvaluationResponse } from '@shared/schemas/evaluation.schema';

export class CreateEvaluationDto {
  @ApiProperty({
    type: String,
    required: true,
    enum: EvaluatableEntityType,
    description: 'Type of entity to be evaluated',
  })
  entityType: EvaluatableEntityType;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the entity to be evaluated',
  })
  entityId: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the evaluation template to use',
  })
  templateId: string;

  @ApiProperty({
    type: [EvaluationResponse],
    required: true,
    description: 'Responses to evaluation criteria',
  })
  responses: EvaluationResponseDto[];

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationType,
    description: 'Type of evaluation being performed',
  })
  evaluationType?: EvaluationType;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date of evaluation (defaults to current date)',
  })
  evaluatedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'General comments about the evaluation',
  })
  comments?: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the user performing the evaluation',
  })
  evaluatedBy: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the company',
  })
  companyId: string;
}

export class EvaluationResponseDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the criterion being evaluated',
  })
  criterionId: string;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    description: 'Score given to the criterion',
  })
  score: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Specific comment for this criterion',
  })
  comment?: string;
}
