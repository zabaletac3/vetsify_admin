import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { WebhookReceivedExpensesSheetAndSurgicalDescriptionDto } from '@shared/dtos/webhooks/webhook-received-expenses-sheet-and-surgical-description.dto';
import { EntityType } from '@shared/enum/generic.enum';
import { AuditLog } from '@shared/schemas/audit-log.schema';
import { Model, Types } from 'mongoose';

@Injectable()
export class WebhooksService {
  logger = new Logger(WebhooksService.name);
  constructor(@InjectModel(AuditLog.name) private auditLogModel: Model<AuditLog>) {}

  async webhookReceivedExpenseSheetAndSurgicalDescription(
    data: WebhookReceivedExpensesSheetAndSurgicalDescriptionDto,
  ) {
    try {
      this.logger.debug(data, 'principal');
      await this.auditLogModel.create({
        entityId: new Types.ObjectId(),
        entityType: EntityType.WEBHOOK,
        action: 'received',
        changes: data,
        timestamp: new Date(),
        changedBy: new Types.ObjectId(),
      });

      return {
        message: 'Webhook received successfully',
      };
    } catch (e) {
      this.logger.debug(e);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
