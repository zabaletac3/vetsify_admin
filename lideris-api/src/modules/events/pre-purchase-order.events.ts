import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistoryDocument,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { Model, Types } from 'mongoose';

export interface PrePurchaseOrderHistoryPayload {
  entityId: Types.ObjectId;
  entityType: HistoryEntityType;
  userId: Types.ObjectId;
  type: HistoryType;
  status: HistoryStatus;
  event: string;
  timestamp?: Date;
}

export class PrePurchaseOrderEvents {
  private logger = new Logger(PrePurchaseOrderEvents.name);

  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(PurchaseWorkflowHistory.name)
    private readonly purchaseWorkflowHistoryModel: Model<PurchaseWorkflowHistoryDocument>,
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<QuotationDocument>,
  ) {}

  @OnEvent('pre-purchase-order-history')
  async handlePrePurchaseOrderHistory(payload: PrePurchaseOrderHistoryPayload) {
    console.log({ EVENT: 'pre-purchase-order-history' });
    try {
      this.logger.log(`Processing pre-purchase order history event: ${payload.event}`);

      if (
        !payload.entityId ||
        !payload.entityType ||
        !payload.userId ||
        !payload.type ||
        !payload.status ||
        !payload.event
      ) {
        this.logger.error('Invalid payload: missing required fields', payload);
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

      this.logger.log(
        `Successfully added history entry to pre-purchase order: ${prePurchaseOrderId}`,
      );

      return {
        success: true,
        prePurchaseOrderId,
        historyEntry,
      };
    } catch (error) {
      this.logger.error('Error processing pre-purchase order history event:', error);
      throw error;
    }
  }
}
