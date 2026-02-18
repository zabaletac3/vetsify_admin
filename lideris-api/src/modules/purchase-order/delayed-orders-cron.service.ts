import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { PurchaseOrderService } from './purchase-order.service';

@Injectable()
export class DelayedOrdersCronService {
  private readonly logger = new Logger(DelayedOrdersCronService.name);

  constructor(private readonly purchaseOrderService: PurchaseOrderService) {}

  /**
   * Executes delayed orders check every day at 6:00 AM
   * Checks all companies automatically
   */
  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  async checkDelayedOrdersDaily() {
    try {
      this.logger.log('Starting daily delayed orders check...');

      const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders();

      this.logger.log(
        `Daily delayed orders check completed: ${result.totalChecked} checked, ${result.updatedToDelayed} updated to delayed, ${result.alreadyDelayed} already delayed, ${result.onTime} on time`,
      );

      // Log details for orders that were updated
      if (result.updatedToDelayed > 0) {
        const updatedOrders = result.details.filter(
          (detail) => detail.status === 'delayed' && detail.daysOverdue > 0,
        );

        this.logger.log(
          `Updated orders to delayed status: ${updatedOrders
            .map((order) => `${order.serial} (${order.daysOverdue} days overdue)`)
            .join(', ')}`,
        );
      }
    } catch (error) {
      this.logger.error('Error in daily delayed orders check:', error);
    }
  }

  /**
   * Executes delayed orders check every 6 hours
   * For more frequent checking if needed
   */
  @Cron(CronExpression.EVERY_6_HOURS)
  async checkDelayedOrdersFrequent() {
    try {
      console.log({ CRON: 'checkDelayedOrdersFrequent' });
      this.logger.log('Starting frequent delayed orders check...');

      const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders();

      if (result.updatedToDelayed > 0) {
        this.logger.log(
          `Frequent check found ${result.updatedToDelayed} orders that needed to be marked as delayed`,
        );
      }
    } catch (error) {
      this.logger.error('Error in frequent delayed orders check:', error);
    }
  }

  /**
   * Executes delayed orders check every Monday at 8:00 AM
   * For a weekly report of delayed orders
   */
  @Cron('0 8 * * 1') // Monday at 8:00 AM
  async weeklyDelayedOrdersReport() {
    try {
      console.log({ CRON: 'weeklyDelayedOrdersReport' });
      this.logger.log('Starting weekly delayed orders report...');

      const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders();

      this.logger.log(
        `Weekly delayed orders report: ${result.totalChecked} total orders checked, ${result.totalChecked - result.onTime} delayed orders found`,
      );

      // Here you could add logic to send email reports
      // or notifications to administrators
    } catch (error) {
      this.logger.error('Error in weekly delayed orders report:', error);
    }
  }

  /**
   * Executes delayed orders check every hour during business hours (8 AM - 6 PM)
   * More frequent checking during business hours
   */
  @Cron('0 8-18 * * 1-5') // Every hour from 8 AM to 6 PM, Monday to Friday
  async checkDelayedOrdersBusinessHours() {
    try {
      console.log({ CRON: 'checkDelayedOrdersBusinessHours' });
      this.logger.log('Starting business hours delayed orders check...');

      const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders();

      if (result.updatedToDelayed > 0) {
        this.logger.log(
          `Business hours check found ${result.updatedToDelayed} orders that needed to be marked as delayed`,
        );
      }
    } catch (error) {
      this.logger.error('Error in business hours delayed orders check:', error);
    }
  }

  /**
   * Executes delayed orders check every 30 minutes during peak hours (9 AM - 5 PM)
   * Most frequent checking during peak business hours
   */
  @Cron('0,30 9-17 * * 1-5') // Every 30 minutes from 9 AM to 5 PM, Monday to Friday
  async checkDelayedOrdersPeakHours() {
    try {
      console.log({ CRON: 'checkDelayedOrdersPeakHours' });
      this.logger.log('Starting peak hours delayed orders check...');

      const result = await this.purchaseOrderService.checkAndUpdateDelayedOrders();

      if (result.updatedToDelayed > 0) {
        this.logger.log(
          `Peak hours check found ${result.updatedToDelayed} orders that needed to be marked as delayed`,
        );
      }
    } catch (error) {
      this.logger.error('Error in peak hours delayed orders check:', error);
    }
  }
}
