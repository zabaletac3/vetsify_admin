import { Injectable, Logger, HttpException, HttpStatus, BadRequestException } from '@nestjs/common';
import {
  DelayedOrdersOperation,
  DelayedOrdersOperationType,
  DelayedOrdersResult,
  CheckDelayedOrdersResult,
  ScheduleDelayedOrdersResult,
  ScheduleMultipleDelayedOrdersResult,
  ScheduleRecurringDelayedOrdersResult,
  TriggerDailyCheckResult,
  TriggerFrequentCheckResult,
} from '@shared/interfaces/delayed-orders-operation.interface';
import { DelayedOrdersHandle } from '@shared/dtos/purchase-order/delayed-orders-handle.dto';
import { DelayedOrdersAction } from '@shared/enum/delayed-orders-action.enum';

import { PurchaseOrderService } from './purchase-order.service';
import { DelayedOrdersSchedulerService } from './delayed-orders-scheduler.service';
import { DelayedOrdersCronService } from './delayed-orders-cron.service';

/**
 * Unified service to handle all delayed orders operations
 * Applies polymorphism to reduce complexity and code duplication
 */
@Injectable()
export class DelayedOrdersUnifiedService {
  private readonly logger = new Logger(DelayedOrdersUnifiedService.name);

  constructor(
    private readonly purchaseOrderService: PurchaseOrderService,
    private readonly delayedOrdersSchedulerService: DelayedOrdersSchedulerService,
    private readonly delayedOrdersCronService: DelayedOrdersCronService,
  ) {}

  /**
   * Handles delayed orders operations using action-based pattern
   * @param delayedOrdersHandle - The delayed orders handle with action and parameters
   * @returns Promise with the operation result
   */
  async handleDelayedOrders(
    delayedOrdersHandle: DelayedOrdersHandle,
  ): Promise<DelayedOrdersResult> {
    const actions: Record<string, (handle: DelayedOrdersHandle) => Promise<DelayedOrdersResult>> = {
      [DelayedOrdersAction.CHECK]: (handle) => {
        return this.executeCheckOperation({
          type: DelayedOrdersOperationType.CHECK,
          companyId: handle.companyId,
        });
      },

      [DelayedOrdersAction.SCHEDULE]: (handle) => {
        if (!handle.companyId) {
          throw new BadRequestException('companyId is required for schedule action');
        }

        return this.executeScheduleOperation({
          type: DelayedOrdersOperationType.SCHEDULE,
          companyId: handle.companyId,
          delayMinutes: handle.delayMinutes,
        });
      },

      [DelayedOrdersAction.SCHEDULE_MULTIPLE]: (handle) => {
        if (!handle.companyIds || handle.companyIds.length === 0) {
          throw new BadRequestException('companyIds is required for schedule-multiple action');
        }

        return this.executeScheduleMultipleOperation({
          type: DelayedOrdersOperationType.SCHEDULE_MULTIPLE,
          companyIds: handle.companyIds,
          delayMinutes: handle.delayMinutes,
        });
      },

      [DelayedOrdersAction.SCHEDULE_RECURRING]: (handle) => {
        if (!handle.companyId) {
          throw new BadRequestException('companyId is required for schedule-recurring action');
        }

        return this.executeScheduleRecurringOperation({
          type: DelayedOrdersOperationType.SCHEDULE_RECURRING,
          companyId: handle.companyId,
          intervalMinutes: handle.intervalMinutes,
          maxExecutions: handle.maxExecutions,
        });
      },

      [DelayedOrdersAction.TRIGGER_DAILY]: (_handle) => {
        return this.executeTriggerDailyOperation({
          type: DelayedOrdersOperationType.TRIGGER_DAILY,
        });
      },

      [DelayedOrdersAction.TRIGGER_FREQUENT]: (_handle) => {
        return this.executeTriggerFrequentOperation({
          type: DelayedOrdersOperationType.TRIGGER_FREQUENT,
        });
      },
    };

    const action = actions[delayedOrdersHandle.action];

    if (!action) {
      throw new BadRequestException(`Unknown action: ${delayedOrdersHandle.action}`);
    }

    return action(delayedOrdersHandle);
  }

  /**
   * Executes a delayed orders operation based on the specified type
   * @param operation - The operation to execute
   * @returns Promise with the operation result
   */
  async executeOperation(operation: DelayedOrdersOperation): Promise<DelayedOrdersResult> {
    try {
      this.logger.log(`Executing operation of type: ${operation.type}`);

      switch (operation.type) {
        case DelayedOrdersOperationType.CHECK:
          return this.executeCheckOperation(operation);

        case DelayedOrdersOperationType.SCHEDULE:
          return this.executeScheduleOperation(operation);

        case DelayedOrdersOperationType.SCHEDULE_MULTIPLE:
          return this.executeScheduleMultipleOperation(operation);

        case DelayedOrdersOperationType.SCHEDULE_RECURRING:
          return this.executeScheduleRecurringOperation(operation);

        case DelayedOrdersOperationType.TRIGGER_DAILY:
          return this.executeTriggerDailyOperation(operation);

        case DelayedOrdersOperationType.TRIGGER_FREQUENT:
          return this.executeTriggerFrequentOperation(operation);

        default:
          throw new HttpException(
            `Unsupported operation type: ${(operation as any).type}`,
            HttpStatus.BAD_REQUEST,
          );
      }
    } catch (error) {
      this.logger.error(`Error executing operation ${operation.type}:`, error);
      throw new HttpException(
        `Error executing operation: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Executes delayed orders verification operation
   */
  private async executeCheckOperation(operation: any): Promise<CheckDelayedOrdersResult> {
    const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders(operation.companyId);

    return {
      success: true,
      message: 'Delayed orders verification completed successfully',
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.CHECK,
      data: result,
    };
  }

  /**
   * Executes single verification scheduling operation
   */
  private async executeScheduleOperation(operation: any): Promise<ScheduleDelayedOrdersResult> {
    const result = await this.delayedOrdersSchedulerService.scheduleDelayedOrdersCheck(
      operation.companyId,
      operation.delayMinutes || 0,
    );

    return {
      success: result.success,
      message: result.message,
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.SCHEDULE,
      data: {
        companyId: operation.companyId,
        scheduledFor:
          result.scheduledFor instanceof Date
            ? result.scheduledFor.toISOString()
            : result.scheduledFor,
        delayMinutes: operation.delayMinutes || 0,
      },
    };
  }

  /**
   * Executes multiple verifications scheduling operation
   */
  private async executeScheduleMultipleOperation(
    operation: any,
  ): Promise<ScheduleMultipleDelayedOrdersResult> {
    const result = await this.delayedOrdersSchedulerService.scheduleMultipleDelayedOrdersChecks(
      operation.companyIds,
      operation.delayMinutes || 0,
    );

    return {
      success: result.success,
      message: result.message,
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.SCHEDULE_MULTIPLE,
      data: {
        scheduledTasks: result.scheduledTasks.map((task) => ({
          ...task,
          scheduledFor:
            task.scheduledFor instanceof Date ? task.scheduledFor.toISOString() : task.scheduledFor,
        })),
      },
    };
  }

  /**
   * Executes recurring verification scheduling operation
   */
  private async executeScheduleRecurringOperation(
    operation: any,
  ): Promise<ScheduleRecurringDelayedOrdersResult> {
    const result = await this.delayedOrdersSchedulerService.scheduleRecurringDelayedOrdersCheck(
      operation.companyId,
      operation.intervalMinutes || 60,
      operation.maxExecutions || 0,
    );

    return {
      success: result.success,
      message: result.message,
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.SCHEDULE_RECURRING,
      data: {
        companyId: operation.companyId,
        intervalMinutes: operation.intervalMinutes || 60,
        maxExecutions: operation.maxExecutions || 0,
      },
    };
  }

  /**
   * Executes daily verification trigger operation
   */
  private async executeTriggerDailyOperation(_operation: any): Promise<TriggerDailyCheckResult> {
    const startTime = new Date();

    await this.delayedOrdersCronService.checkDelayedOrdersDaily();

    return {
      success: true,
      message: 'Daily delayed orders verification triggered successfully',
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.TRIGGER_DAILY,
      data: {
        executionTime: startTime.toISOString(),
      },
    };
  }

  /**
   * Executes frequent verification trigger operation
   */
  private async executeTriggerFrequentOperation(
    _operation: any,
  ): Promise<TriggerFrequentCheckResult> {
    const startTime = new Date();

    await this.delayedOrdersCronService.checkDelayedOrdersFrequent();

    return {
      success: true,
      message: 'Frequent delayed orders verification triggered successfully',
      timestamp: new Date().toISOString(),
      operationType: DelayedOrdersOperationType.TRIGGER_FREQUENT,
      data: {
        executionTime: startTime.toISOString(),
      },
    };
  }

  /**
   * Validates that an operation has the required parameters
   * @param operation - The operation to validate
   * @throws HttpException if the operation is not valid
   */
  validateOperation(operation: DelayedOrdersOperation): void {
    switch (operation.type) {
      case DelayedOrdersOperationType.SCHEDULE:
      case DelayedOrdersOperationType.SCHEDULE_RECURRING:
        if (!operation.companyId) {
          throw new HttpException(
            'companyId is required for scheduling operations',
            HttpStatus.BAD_REQUEST,
          );
        }
        break;

      case DelayedOrdersOperationType.SCHEDULE_MULTIPLE:
        if (!operation.companyIds || operation.companyIds.length === 0) {
          throw new HttpException(
            'companyIds is required for multiple scheduling operations',
            HttpStatus.BAD_REQUEST,
          );
        }
        break;

      case DelayedOrdersOperationType.CHECK:
      case DelayedOrdersOperationType.TRIGGER_DAILY:
      case DelayedOrdersOperationType.TRIGGER_FREQUENT:
        // No additional parameters required
        break;

      default:
        throw new HttpException(
          `Invalid operation type: ${(operation as any).type}`,
          HttpStatus.BAD_REQUEST,
        );
    }
  }

  /**
   * Gets information about available operation types
   * @returns Information about supported operations
   */
  getAvailableOperations(): Array<{
    type: DelayedOrdersOperationType;
    description: string;
    requiredParams: string[];
    optionalParams: string[];
  }> {
    return [
      {
        type: DelayedOrdersOperationType.CHECK,
        description: 'Verifies and updates the status of delayed orders',
        requiredParams: [],
        optionalParams: ['companyId'],
      },
      {
        type: DelayedOrdersOperationType.SCHEDULE,
        description: 'Schedules a single delayed orders verification',
        requiredParams: ['companyId'],
        optionalParams: ['delayMinutes'],
      },
      {
        type: DelayedOrdersOperationType.SCHEDULE_MULTIPLE,
        description: 'Schedules multiple delayed orders verifications',
        requiredParams: ['companyIds'],
        optionalParams: ['delayMinutes'],
      },
      {
        type: DelayedOrdersOperationType.SCHEDULE_RECURRING,
        description: 'Schedules recurring delayed orders verifications',
        requiredParams: ['companyId'],
        optionalParams: ['intervalMinutes', 'maxExecutions'],
      },
      {
        type: DelayedOrdersOperationType.TRIGGER_DAILY,
        description: 'Manually triggers daily delayed orders verification',
        requiredParams: [],
        optionalParams: [],
      },
      {
        type: DelayedOrdersOperationType.TRIGGER_FREQUENT,
        description: 'Manually triggers frequent delayed orders verification',
        requiredParams: [],
        optionalParams: [],
      },
    ];
  }
}
