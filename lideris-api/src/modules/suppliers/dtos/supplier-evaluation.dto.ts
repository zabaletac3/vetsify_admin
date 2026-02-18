import { ApiProperty } from '@nestjs/swagger';
import PaginationDto from '@shared/dtos/pagination.dto';
import { EvaluationStatus } from '@shared/enum/evaluation.enum';

export class SupplierEvaluationResponseDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the criterion being evaluated',
  })
  criterionId: string;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: 1,
    maximum: 5,
    description: 'Score given to the criterion (1-5)',
  })
  score: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Specific comment for this criterion',
  })
  comment?: string;
}

export class RespondSupplierEvaluationDto {
  @ApiProperty({
    type: [SupplierEvaluationResponseDto],
    required: true,
    description: 'Responses to evaluation criteria',
  })
  responses: SupplierEvaluationResponseDto[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'General comments about the evaluation',
  })
  comments?: string;
}

export class StartSupplierEvaluationDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'ID of the user starting the evaluation (if different from authenticated user)',
  })
  userId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Initial comments for the evaluation',
  })
  initialComments?: string;
}

export class CreatePurchaseOrderEvaluationDto {
  @ApiProperty({
    type: [SupplierEvaluationResponseDto],
    required: true,
    description: 'Responses to evaluation criteria for the purchase order evaluation',
  })
  responses: SupplierEvaluationResponseDto[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'Comments about the purchase order evaluation',
  })
  comments?: string;
}

export class SupplierEvaluationsFiltersDto {
  @ApiProperty({
    type: String,
    required: false,
    enum: ['active', 'archived', 'deleted'],
    description: 'Filter by evaluation status',
  })
  status?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by purchase order ID',
  })
  purchaseOrderId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by purchase order serial',
  })
  purchaseOrderSerial?: string;

  @ApiProperty({
    type: Number,
    required: false,
    default: 10,
    description: 'Number of results to return',
  })
  limit?: number;

  @ApiProperty({
    type: Number,
    required: false,
    default: 0,
    description: 'Number of results to skip',
  })
  skip?: number;
}

export class SupplierEvaluationStatsDto {
  @ApiProperty({
    type: Number,
    required: true,
    description: 'Total number of evaluations',
  })
  totalEvaluations: number;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Average score across all evaluations',
  })
  averageScore: number;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Weighted average score',
  })
  weightedAverage: number;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date of the last evaluation',
  })
  lastEvaluationDate?: Date;

  @ApiProperty({
    type: Object,
    required: false,
    description: 'Current active evaluation if exists',
  })
  currentEvaluation?: any;
}

export class SupplierEvaluationStatsDtoWithPagination extends PaginationDto {
  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationStatus,
    description: 'Filter by evaluation status',
  })
  status?: EvaluationStatus;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by purchase order ID',
  })
  purchaseOrderId?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by purchase order serial',
  })
  purchaseOrderSerial?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by evaluation start date',
  })
  startDate?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by evaluation end date',
  })
  endDate?: Date;
}
