import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { Logger } from '@nestjs/common';
import { ItemPurchase } from '@shared/schemas/purchase-request.schema';

export class RegisterApprovedItems {
  private readonly logger = new Logger(RegisterApprovedItems.name);

  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
  ) {}

  async registerApprovedItems(
    preOrderId: Types.ObjectId,
    itemsApproved: Array<{
      itemId: Types.ObjectId;
      quantity: number;
      purchaseOrderId: Types.ObjectId;
    }>,
  ): Promise<void> {
    try {
      const preOrder = await this.prePurchaseOrderModel
        .findById(preOrderId, { _id: 1, items: 1 })
        .exec();

      if (!preOrder) {
        this.logger.error(`Pre-purchase order not found: ${preOrderId}`);

        return;
      }

      for (const ap of itemsApproved) {
        const preOrderItem = preOrder.items.find((item: ItemPurchase) => {
          const itemId = item.idProduct ? item.idProduct : item.idService;

          return itemId.toString() === ap.itemId.toString();
        });

        if (!preOrderItem) {
          this.logger.error(`Item not in preOrder: ${ap.itemId}`);
          continue;
        }

        if (ap.quantity > preOrderItem.pendingApproval) {
          this.logger.error(
            `Quantity to approve is more than pendingApproval: ${ap.quantity} > ${preOrderItem.pendingApproval}`,
          );
          continue;
        }

        preOrderItem.quantityApproved = (preOrderItem.quantityApproved || 0) + ap.quantity;
        preOrderItem.pendingApproval = (preOrderItem.pendingApproval || 0) - ap.quantity;

        if (!preOrderItem.purchaseOrderIds) preOrderItem.purchaseOrderIds = [];
        if (!preOrderItem.purchaseOrderIds.some((id) => id.equals(ap.purchaseOrderId))) {
          preOrderItem.purchaseOrderIds.push(ap.purchaseOrderId);
        }
      }

      const preOrderSaved = await preOrder.save();

      this.logger.log(`☑️ PreOrder items updated: ${preOrderSaved._id}`);
    } catch (error) {
      this.logger.error('Error registering approved items:', error);
    }
  }
}
