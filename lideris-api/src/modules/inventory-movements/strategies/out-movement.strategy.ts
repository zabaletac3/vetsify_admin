import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  Inventory,
  InventoryDocument,
  InventoryMovement,
  InventoryMovementDocument,
} from '@shared/schemas/inventory.schema';
import { Connection, Model } from 'mongoose';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { MovementType } from 'src/modules/inventory/inventory.enum';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';

import { SharedImplementationsService } from '../shared-implementations.service';

import { MovementStrategy } from './base.strategy.interface';

@Injectable()
export class OutMovementStrategy implements MovementStrategy {
  constructor(
    @InjectModel(InventoryMovement.name)
    private inventoryMovementModel: Model<InventoryMovementDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly sharedImplementationsService: SharedImplementationsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async apply(inventoryMovementDto: InventoryMovementDto) {
    if (inventoryMovementDto.type !== MovementType.Out) {
      throw new BadRequestException('Invalid movement type');
    }

    await this.sharedImplementationsService.validateProductAndWarehouseExistence(
      inventoryMovementDto,
    );

    this.eventEmitter.emit('inventory.out.movement', inventoryMovementDto);

    return {
      message: 'Inventory movement created successfully',
    };
  }

  @OnEvent('inventory.out.movement')
  async handleOutMovement(inventoryMovementDto: InventoryMovementDto) {
    const session = await this.connection.startSession();

    session.startTransaction();

    try {
      const inventory = await this.inventoryModel.findOne({
        productId: inventoryMovementDto.productId,
      });

      if (inventory.stock < inventoryMovementDto.quantity) {
        throw new BadRequestException('Insufficient stock');
      }

      const lotsToUpdate: InventoryLotsDocument[] = [];

      const product = await this.productModel.findById(inventoryMovementDto.productId);

      if (product.requiresBatch) {
        // Orden ascendente → for apply FEFO
        const inventoryLots = await this.inventoryLotsModel
          .find({
            productId: inventoryMovementDto.productId,
            warehouseId: inventoryMovementDto.warehouseId,
            departmentId: inventoryMovementDto.departmentId,
            quantity: { $gt: 0 },
          })
          .sort({ expirationDate: 1 })
          .session(session);

        /**👉 Select the lots to apply FEFO 👈 */
        const selectedLots = this.sharedImplementationsService.selectLotsByFefo(
          inventoryLots,
          inventoryMovementDto.quantity,
        );

        for (const item of selectedLots) {
          const lot = await this.inventoryLotsModel.findById(item.lotId).session(session);

          if (!lot) {
            throw new NotFoundException(`Lote ${item.lotNumber} no encontrado`);
          }

          lot.quantity -= item.taken;
          await lot.save({ session });

          lotsToUpdate.push(lot);
        }
      }

      // return lotsToUpdate;

      // 7. Register out movement
      const movement = new this.inventoryMovementModel({
        ...inventoryMovementDto,
        movementDate: new Date(),
        //TODO: Change for the real user
        performedBy: 'system',
      });

      await movement.save({ session });

      // 8. Recalculate global stock and inventory
      const totalStock = await this.sharedImplementationsService.getTotalStockFromLots(
        inventoryMovementDto.productId,
        session,
      );

      inventory.stock = totalStock;
      //TODO: Apply change for reserved and available

      await inventory.save({ session });

      // 9. Confirm transaction
      await session.commitTransaction();

      return {
        success: true,
        movement: movement.toObject(),
        updatedLots: lotsToUpdate.map((l) => l.toObject()),
        inventory: inventory.toObject(),
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }
}
