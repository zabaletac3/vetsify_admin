import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';
import { MovementType } from 'src/modules/inventory/inventory.enum';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import {
  InventoryMovement,
  InventoryMovementDocument,
  Inventory,
  InventoryDocument,
} from '@shared/schemas/inventory.schema';
import { Model, Connection } from 'mongoose';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';

import { SharedImplementationsService } from '../shared-implementations.service';

import { MovementStrategy } from './base.strategy.interface';

@Injectable()
export class InMovementStrategy implements MovementStrategy {
  constructor(
    @InjectModel(InventoryMovement.name)
    private inventoryMovementModel: Model<InventoryMovementDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly sharedImplementationsService: SharedImplementationsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async apply(inventoryMovementDto: InventoryMovementDto) {
    try {
      if (inventoryMovementDto.type !== MovementType.In) {
        throw new BadRequestException('Invalid movement type');
      }

      await this.sharedImplementationsService.validateProductAndWarehouseExistence(
        inventoryMovementDto,
      );

      this.eventEmitter.emit('inventory.in.movement', inventoryMovementDto);

      return {
        message: 'Inventory movement created successfully',
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  @OnEvent('inventory.in.movement')
  async handleInMovement(inventoryMovementDto: InventoryMovementDto) {
    const session = await this.connection.startSession();

    session.startTransaction();

    try {
      const inventory = await this.inventoryModel.findOne({
        productId: inventoryMovementDto.productId,
      });

      //TODO:Apply change for put user
      const inventoryMovement = new this.inventoryMovementModel(inventoryMovementDto);

      let inventoryLots: InventoryLotsDocument;

      if (inventoryMovementDto.batchNumber) {
        inventoryLots = new this.inventoryLotsModel({
          productId: inventoryMovementDto.productId,
          warehouseId: inventoryMovementDto?.warehouseId,
          slot: inventoryMovementDto?.slot,
          departmentId: inventoryMovementDto?.departmentId,
          batchNumber: inventoryMovementDto.batchNumber,
          expirationDate: inventoryMovementDto.expirationDate,
          quantity: inventoryMovementDto.quantity,
        });
      }

      await inventoryMovement.save({ session });
      await inventoryLots.save({ session });

      // const totalStock = await this.sharedImplementationsService.getTotalStockFromLots(
      //   inventoryMovementDto.productId,
      //   session,
      // );

      inventory.stock += inventoryMovementDto.quantity;
      inventory.available += inventoryMovementDto.quantity;

      await inventory.save({ session });

      await session.commitTransaction();
    } catch (e) {
      await session.abortTransaction();
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    } finally {
      await session.endSession();
    }
  }
}
