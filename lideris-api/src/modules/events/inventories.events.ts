import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import { CreateInventoryDto } from '@shared/dtos/inventory/create-inventory.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Inventory, InventoryDocument } from '@shared/schemas/inventory.schema';

import { InventoryService } from '../inventory/inventory.service';
import { ProductsService } from '../products/products.service';

export class InventoryCreatedEvent {
  constructor(
    public readonly productId: string,
    public readonly departmentId?: string,
    public readonly warehouseId?: string,
    public readonly quantity?: number,
    public readonly slot?: string,
  ) {}
}

@Injectable()
export class InventoriesEventsListener {
  private readonly logger = new Logger(InventoriesEventsListener.name);

  constructor(
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    private readonly inventoryService: InventoryService,
    private readonly productService: ProductsService,
  ) {}

  @OnEvent('product.created')
  async handleProductCreated(payload: InventoryCreatedEvent) {
    try {
      const currentProductStock = payload.quantity > 0 ? payload.quantity : 0;

      const existingInventory = await this.inventoryModel.findOne({
        productId: new Types.ObjectId(payload.productId),
      });

      if (existingInventory) {
        this.logger.warn(
          `Inventory already exists for product ${payload.productId}, skipping creation.`,
        );

        return;
      }

      const product = await this.productService.findOne(payload.productId);

      const inventory: CreateInventoryDto = {
        productId: new Types.ObjectId(payload.productId),
        warehouseId: payload.warehouseId ? new Types.ObjectId(payload.warehouseId) : undefined,
        departmentId: payload.departmentId ? new Types.ObjectId(payload.departmentId) : undefined,
        stock: currentProductStock,
        available: currentProductStock,
        minimumStockAlert: product.minStockLevel,
        batchNumber: product.batchNumber ? product.batchNumber : undefined,
        batchExpirationDate: product.batchExpirationDate ? product.batchExpirationDate : undefined,
        slot: payload.slot ? payload.slot : undefined,
      };

      const inventoryCreated = await this.inventoryService.create(inventory);

      if (inventoryCreated) {
        this.logger.log('Inventory created successfully for product', product._id);
      }

      return inventoryCreated;
    } catch (error) {
      console.log('Error', error);
      this.logger.error('Error on handleProductCreated', error);
    }
  }
}
