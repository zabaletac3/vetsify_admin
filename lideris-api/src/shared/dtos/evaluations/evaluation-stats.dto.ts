import { ApiProperty } from '@nestjs/swagger';

export class CriterionBreakdownDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Name of the criterion',
  })
  criterionName: string;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Average score for this criterion',
  })
  average: number;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Trend value for this criterion',
  })
  trend: number;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Number of evaluations for this criterion',
  })
  evaluationCount: number;
}

export class IndustryComparisonDto {
  @ApiProperty({
    type: Number,
    required: true,
    description: 'Industry average score',
  })
  industryAverage: number;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Percentile ranking compared to industry',
  })
  percentile: number;
}

export class EvaluationStatsDto {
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
    type: String,
    required: false,
    enum: ['improving', 'declining', 'stable'],
    description: 'Evaluation trend over time',
  })
  evaluationTrend?: 'improving' | 'declining' | 'stable';

  @ApiProperty({
    type: [CriterionBreakdownDto],
    required: false,
    description: 'Breakdown of scores by criterion',
  })
  criteriaBreakdown?: CriterionBreakdownDto[];

  @ApiProperty({
    type: IndustryComparisonDto,
    required: false,
    description: 'Comparison with industry averages',
  })
  comparisonWithIndustry?: IndustryComparisonDto;
}

export class EvaluationFiltersDto {
  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by entity type',
  })
  entityType?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by evaluation type',
  })
  evaluationType?: string;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by minimum score',
  })
  minScore?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Filter by maximum score',
  })
  maxScore?: number;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by start date',
  })
  startDate?: Date;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Filter by end date',
  })
  endDate?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Filter by evaluator user ID',
  })
  evaluatorId?: string;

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
