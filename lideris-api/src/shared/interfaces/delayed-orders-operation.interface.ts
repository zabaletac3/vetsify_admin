/**
 * Available operation types for delayed orders
 */
export enum DelayedOrdersOperationType {
  CHECK = 'check',
  SCHEDULE = 'schedule',
  SCHEDULE_MULTIPLE = 'schedule_multiple',
  SCHEDULE_RECURRING = 'schedule_recurring',
  TRIGGER_DAILY = 'trigger_daily',
  TRIGGER_FREQUENT = 'trigger_frequent',
}

/**
 * Base interface for all delayed orders operations
 */
export interface BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType;
  companyId?: string;
}

/**
 * Delayed orders verification operation
 */
export interface CheckDelayedOrdersOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.CHECK;
  companyId?: string;
}

/**
 * Single verification scheduling operation
 */
export interface ScheduleDelayedOrdersOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.SCHEDULE;
  companyId: string;
  delayMinutes?: number;
}

/**
 * Multiple verifications scheduling operation
 */
export interface ScheduleMultipleDelayedOrdersOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.SCHEDULE_MULTIPLE;
  companyIds: string[];
  delayMinutes?: number;
}

/**
 * Recurring verification scheduling operation
 */
export interface ScheduleRecurringDelayedOrdersOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.SCHEDULE_RECURRING;
  companyId: string;
  intervalMinutes?: number;
  maxExecutions?: number;
}

/**
 * Daily verification trigger operation
 */
export interface TriggerDailyCheckOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.TRIGGER_DAILY;
}

/**
 * Frequent verification trigger operation
 */
export interface TriggerFrequentCheckOperation extends BaseDelayedOrdersOperation {
  type: DelayedOrdersOperationType.TRIGGER_FREQUENT;
}

/**
 * Union of all operation types
 */
export type DelayedOrdersOperation =
  | CheckDelayedOrdersOperation
  | ScheduleDelayedOrdersOperation
  | ScheduleMultipleDelayedOrdersOperation
  | ScheduleRecurringDelayedOrdersOperation
  | TriggerDailyCheckOperation
  | TriggerFrequentCheckOperation;

/**
 * Base result for all operations
 */
export interface BaseDelayedOrdersResult {
  success: boolean;
  message: string;
  timestamp: string;
  operationType: DelayedOrdersOperationType;
}

/**
 * Delayed orders verification result
 */
export interface CheckDelayedOrdersResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.CHECK;
  data: {
    totalChecked: number;
    updatedToDelayed: number;
    alreadyDelayed: number;
    onTime: number;
    details: Array<{
      orderId: string;
      serial: string;
      status: string;
      estimatedDelivery: Date;
      daysOverdue: number;
    }>;
  };
}

/**
 * Single verification scheduling result
 */
export interface ScheduleDelayedOrdersResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.SCHEDULE;
  data: {
    companyId: string;
    scheduledFor: string;
    delayMinutes: number;
  };
}

/**
 * Multiple verifications scheduling result
 */
export interface ScheduleMultipleDelayedOrdersResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.SCHEDULE_MULTIPLE;
  data: {
    scheduledTasks: Array<{
      companyId: string;
      scheduledFor: string;
      success: boolean;
    }>;
  };
}

/**
 * Recurring verification scheduling result
 */
export interface ScheduleRecurringDelayedOrdersResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.SCHEDULE_RECURRING;
  data: {
    companyId: string;
    intervalMinutes: number;
    maxExecutions: number;
  };
}

/**
 * Daily verification trigger result
 */
export interface TriggerDailyCheckResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.TRIGGER_DAILY;
  data: {
    executionTime: string;
  };
}

/**
 * Frequent verification trigger result
 */
export interface TriggerFrequentCheckResult extends BaseDelayedOrdersResult {
  operationType: DelayedOrdersOperationType.TRIGGER_FREQUENT;
  data: {
    executionTime: string;
  };
}

/**
 * Union of all result types
 */
export type DelayedOrdersResult =
  | CheckDelayedOrdersResult
  | ScheduleDelayedOrdersResult
  | ScheduleMultipleDelayedOrdersResult
  | ScheduleRecurringDelayedOrdersResult
  | TriggerDailyCheckResult
  | TriggerFrequentCheckResult;
