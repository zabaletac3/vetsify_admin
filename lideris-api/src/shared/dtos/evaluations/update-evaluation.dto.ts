import { ApiProperty } from '@nestjs/swagger';
import { EvaluationType, EvaluationConstants } from '@shared/enum/evaluation.enum';
import { EvaluationResponse } from '@shared/schemas/evaluation.schema';

export class UpdateEvaluationDto {
  @ApiProperty({
    type: [EvaluationResponse],
    required: false,
    description: 'Updated responses to evaluation criteria',
  })
  responses?: EvaluationResponseDto[];

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationType,
    description: 'Updated type of evaluation',
  })
  evaluationType?: EvaluationType;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Updated date of evaluation',
  })
  evaluatedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated general comments about the evaluation',
  })
  comments?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Reason for the update',
  })
  updateReason?: string;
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
    description: 'Updated score given to the criterion',
  })
  score: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Updated specific comment for this criterion',
  })
  comment?: string;
}
