import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class DelayedOrdersSchedulerService {
  private readonly logger = new Logger(DelayedOrdersSchedulerService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Schedules a delayed orders check for a specific company
   * @param companyId - Company ID to check
   * @param delayMinutes - Delay in minutes before execution
   * @returns Promise with the scheduled task result
   */
  async scheduleDelayedOrdersCheck(
    companyId: string,
    delayMinutes: number = 0,
  ): Promise<{
    success: boolean;
    message: string;
    scheduledFor: Date;
    companyId: string;
  }> {
    try {
      const scheduledFor = new Date();

      scheduledFor.setMinutes(scheduledFor.getMinutes() + delayMinutes);

      this.logger.log(
        `Scheduling delayed orders check for company ${companyId} in ${delayMinutes} minutes`,
      );

      // If delay is 0, execute immediately
      if (delayMinutes === 0) {
        return await this.executeDelayedOrdersCheck(companyId);
      }

      // Schedule for later execution
      setTimeout(
        async () => {
          try {
            await this.executeDelayedOrdersCheck(companyId);
          } catch (error) {
            this.logger.error(
              `Error executing scheduled delayed orders check for company ${companyId}:`,
              error,
            );
          }
        },
        delayMinutes * 60 * 1000,
      );

      return {
        success: true,
        message: `Delayed orders check scheduled for company ${companyId}`,
        scheduledFor,
        companyId,
      };
    } catch (error) {
      this.logger.error('Error scheduling delayed orders check:', error);
      throw error;
    }
  }

  /**
   * Executes delayed orders check by calling the API endpoint
   * @param companyId - Company ID to check
   * @returns Promise with the execution result
   */
  private async executeDelayedOrdersCheck(companyId: string): Promise<{
    success: boolean;
    message: string;
    scheduledFor: Date;
    companyId: string;
  }> {
    try {
      const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
      const endpoint = `${baseUrl}/api/v1/purchase-order/check-delayed-orders?companyId=${companyId}`;

      this.logger.log(`Executing delayed orders check for company ${companyId}`);

      const response = await firstValueFrom(
        this.httpService.post(
          endpoint,
          {},
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const result = response.data;

      this.logger.log(
        `Delayed orders check completed for company ${companyId}: ${result.totalChecked} checked, ${result.updatedToDelayed} updated to delayed`,
      );

      return {
        success: true,
        message: `Delayed orders check completed successfully for company ${companyId}`,
        scheduledFor: new Date(),
        companyId,
      };
    } catch (error) {
      this.logger.error(`Error executing delayed orders check for company ${companyId}:`, error);
      throw error;
    }
  }

  /**
   * Schedules multiple delayed orders checks for different companies
   * @param companyIds - Array of company IDs to check
   * @param delayMinutes - Delay in minutes before execution
   * @returns Promise with the scheduled tasks results
   */
  async scheduleMultipleDelayedOrdersChecks(
    companyIds: string[],
    delayMinutes: number = 0,
  ): Promise<{
    success: boolean;
    message: string;
    scheduledTasks: Array<{
      companyId: string;
      scheduledFor: Date;
      success: boolean;
    }>;
  }> {
    try {
      const scheduledTasks = [];

      for (const companyId of companyIds) {
        try {
          const result = await this.scheduleDelayedOrdersCheck(companyId, delayMinutes);

          scheduledTasks.push({
            companyId,
            scheduledFor: result.scheduledFor,
            success: result.success,
          });
        } catch (error) {
          this.logger.error(`Error scheduling check for company ${companyId}:`, error);

          scheduledTasks.push({
            companyId,
            scheduledFor: new Date(),
            success: false,
          });
        }
      }

      const successCount = scheduledTasks.filter((task) => task.success).length;

      return {
        success: successCount > 0,
        message: `Scheduled ${successCount}/${companyIds.length} delayed orders checks successfully`,
        scheduledTasks,
      };
    } catch (error) {
      this.logger.error('Error scheduling multiple delayed orders checks:', error);
      throw error;
    }
  }

  /**
   * Gets delayed orders statistics for a specific company
   * @param companyId - Company ID
   * @returns Promise with delayed orders statistics
   */
  async getDelayedOrdersStats(companyId: string): Promise<any> {
    try {
      const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
      const endpoint = `${baseUrl}/api/v1/purchase-order/delayed-orders-stats/${companyId}`;

      this.logger.log(`Getting delayed orders stats for company ${companyId}`);

      const response = await firstValueFrom(
        this.httpService.get(endpoint, {
          headers: {
            'Content-Type': 'application/json',
          },
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Error getting delayed orders stats for company ${companyId}:`, error);
      throw error;
    }
  }

  /**
   * Schedules a recurring delayed orders check
   * @param companyId - Company ID to check
   * @param intervalMinutes - Interval in minutes between checks
   * @param maxExecutions - Maximum number of executions (0 = unlimited)
   * @returns Promise with the recurring task setup result
   */
  async scheduleRecurringDelayedOrdersCheck(
    companyId: string,
    intervalMinutes: number = 60,
    maxExecutions: number = 0,
  ): Promise<{
    success: boolean;
    message: string;
    companyId: string;
    intervalMinutes: number;
    maxExecutions: number;
  }> {
    try {
      let executionCount = 0;

      const intervalId = setInterval(
        async () => {
          try {
            executionCount++;

            this.logger.log(
              `Executing recurring delayed orders check #${executionCount} for company ${companyId}`,
            );

            await this.executeDelayedOrdersCheck(companyId);

            // Stop if max executions reached
            if (maxExecutions > 0 && executionCount >= maxExecutions) {
              clearInterval(intervalId);

              this.logger.log(
                `Recurring delayed orders check completed for company ${companyId} after ${executionCount} executions`,
              );
            }
          } catch (error) {
            this.logger.error(
              `Error in recurring delayed orders check for company ${companyId}:`,
              error,
            );
          }
        },
        intervalMinutes * 60 * 1000,
      );

      this.logger.log(
        `Recurring delayed orders check scheduled for company ${companyId} every ${intervalMinutes} minutes`,
      );

      return {
        success: true,
        message: `Recurring delayed orders check scheduled for company ${companyId}`,
        companyId,
        intervalMinutes,
        maxExecutions,
      };
    } catch (error) {
      this.logger.error('Error scheduling recurring delayed orders check:', error);
      throw error;
    }
  }
}
