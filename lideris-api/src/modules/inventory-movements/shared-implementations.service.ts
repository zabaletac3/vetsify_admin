import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Warehouse, WarehouseDocument } from '@shared/schemas/warehouse.schema';
import { ClientSession, Model, Types } from 'mongoose';

export interface SelectedLot {
  lotId: string;
  lotNumber: string;
  taken: number;
}

@Injectable()
export class SharedImplementationsService {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(Warehouse.name)
    private warehouseModel: Model<WarehouseDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
  ) {}

  /**
   * Validates the product and warehouse existence
   * @param inventoryMovementDto - The inventory movement dto
   * @returns void
   */
  async validateProductAndWarehouseExistence(
    inventoryMovementDto: InventoryMovementDto,
  ): Promise<void> {
    const product = await this.productModel.findById(inventoryMovementDto.productId);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (inventoryMovementDto.warehouseId) {
      const warehouse = await this.warehouseModel.findById(inventoryMovementDto.warehouseId);

      if (!warehouse) {
        throw new NotFoundException('Warehouse not found');
      }

      if (inventoryMovementDto.slot) {
        if (!warehouse.slots.includes(inventoryMovementDto.slot)) {
          throw new NotFoundException('Slot not found');
        }
      }
    }
  }

  /**
   * Selects the lots to be used for the movement based on the FEFO (First Expiration First Out) strategy
   * @param lots - The lots to be selected from
   * @param requiredQuantity - The quantity to be taken
   * @returns The selected lots
   */
  selectLotsByFefo(lots: InventoryLotsDocument[], requiredQuantity: number): SelectedLot[] {
    //Array for selected lots
    const selected: SelectedLot[] = [];
    //Remaining quantity to be taken
    let remaining = requiredQuantity;

    // loop through lots and select the first one that has enough stock
    for (const lot of lots) {
      // If there is no remaining quantity to be taken, break the loop
      if (remaining <= 0) break;

      // Take the minimum between:
      // - The remaining quantity in this lot
      // - The quantity still needed to be assigned
      const take = Math.min(lot.quantity, remaining);

      // Add the selected lot to the array
      selected.push({
        lotId: lot._id.toString(),
        lotNumber: lot.batchNumber,
        taken: take,
      });

      // Subtract the taken quantity from the remaining quantity
      remaining -= take;
    }

    return selected;
  }

  /**
   * Gets the total stock from the lots
   * @param productId - The product id
   * @param session - The session
   * @returns The total stock
   */
  async getTotalStockFromLots(productId: string, session: ClientSession) {
    const result = await this.inventoryLotsModel.aggregate(
      [
        {
          $match: {
            productId: new Types.ObjectId(productId),
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$quantity' },
          },
        },
      ],
      { session },
    );

    return result.length > 0 ? result[0].total : 0;
  }
}
