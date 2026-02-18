import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryStatus, HistoryType } from '@shared/enum/generic.enum';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistoryDocument,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { Job } from 'bullmq';
import { Model, Types } from 'mongoose';

export interface PrePurchaseOrderHistoryPayload {
  entityId: string;
  entityType: HistoryEntityType;
  userId: string;
  type: HistoryType;
  status: HistoryStatus;
  event: string;
  timestamp?: Date;
}

export class HandlePrePurchaseOrderHistory {
  private logger = new Logger(HandlePrePurchaseOrderHistory.name);

  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(PurchaseWorkflowHistory.name)
    private readonly purchaseWorkflowHistoryModel: Model<PurchaseWorkflowHistoryDocument>,
  ) {}

  async execute(job: Job) {
    try {
      this.logger.log(`☑️ Processing pre-purchase order history event`);
      this.logger.debug(`Received payload: ${JSON.stringify(job.data)}`);

      const payload = job.data;

      if (
        !payload.entityId ||
        !payload.entityType ||
        !payload.userId ||
        !payload.type ||
        !payload.status ||
        !payload.event
      ) {
        this.logger.error('Invalid payload: missing required fields', payload);
        throw new Error('Invalid payload: missing required fields');
      }

      const historyEntry: PurchaseWorkflowHistory = {
        entityId: payload.entityId,
        entityType: payload.entityType,
        userId: payload.userId,
        type: payload.type,
        status: payload.status,
        event: payload.event,
        timestamp: payload.timestamp || new Date(),
      };

      const purchaseWorkflowHistory = await this.purchaseWorkflowHistoryModel.create(historyEntry);

      let prePurchaseOrderId: Types.ObjectId;

      if (payload.entityType === HistoryEntityType.PRE_PURCHASE_ORDER) {
        prePurchaseOrderId = payload.entityId;
      } else if (payload.entityType === HistoryEntityType.QUOTATION) {
        const prePurchaseOrder = await this.prePurchaseOrderModel
          .exists({
            quotationIds: payload.entityId,
            deletedAt: null,
          })
          .lean();

        if (!prePurchaseOrder) {
          this.logger.error(`Pre-purchase order not found for quotation: ${payload.entityId}`);
          throw new Error(`Pre-purchase order not found for quotation: ${payload.entityId}`);
        }

        prePurchaseOrderId = prePurchaseOrder._id;
      } else {
        this.logger.error(`Unsupported entity type: ${payload.entityType}`);
        throw new Error(`Unsupported entity type: ${payload.entityType}`);
      }

      const updatedOrder = await this.prePurchaseOrderModel.findByIdAndUpdate(
        prePurchaseOrderId,
        {
          $push: {
            history: purchaseWorkflowHistory._id,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!updatedOrder) {
        this.logger.error(`Pre-purchase order not found: ${prePurchaseOrderId}`);
        throw new Error(`Pre-purchase order not found: ${prePurchaseOrderId}`);
      }

      this.logger.log(`☑️ Pre-purchase order history added: ${prePurchaseOrderId}`);
    } catch (error) {
      this.logger.error('Error processing pre-purchase order history event:', error);
      throw error;
    }
  }
}
