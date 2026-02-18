/**
 * DTO for calculating retention
 */
export class CalculateRetentionInputDto {
  conceptCode: string;
  grossAmount: number;
  isDeclarant: boolean;
  taxYear?: number;
}

export class CalculateIcaInputDto {
  activityCode: string;
  grossAmount: number;
  municipality: string;
  taxYear?: number;
}

/**
 * Result of a retention calculation
 */
export class RetentionResultResponseDto {
  conceptName: string;
  conceptCode: string;
  grossAmount: number;
  minimumBase: number;
  exceedsMinimumBase: boolean;
  appliedRate: number;
  retainedAmount: number;
  netPayable: number;
}

/**
 * Result of an ICA retention calculation
 */
export class IcaRetentionResultResponseDto {
  activityName: string;
  activityCode: string;
  grossAmount: number;
  ratePerMil: number;
  rateAsPercentage: number;
  retainedAmount: number;
  netPayable: number;
}
