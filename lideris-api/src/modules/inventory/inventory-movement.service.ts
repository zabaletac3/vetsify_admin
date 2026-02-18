import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import {
  Inventory,
  InventoryDocument,
  InventoryMovement,
  InventoryMovementDocument,
} from '@shared/schemas/inventory.schema';
import { Model } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { MovementType } from './inventory.enum';

@Injectable()
export class InventoryMovementService {
  private readonly movementStrategies: Record<
    MovementType,
    (inventory: InventoryDocument, dto: InventoryMovementDto) => number
  > = {
    [MovementType.In]: this.handleInMovement.bind(this),
    [MovementType.Out]: this.handleOutMovement.bind(this),
    [MovementType.Adjustment]: this.handleAdjustmentMovement.bind(this),
    [MovementType.Transfer]: this.handleTransferMovement.bind(this),
    [MovementType.Expired]: this.handleExpiredMovement.bind(this),
    [MovementType.Return]: this.handleReturnMovement.bind(this),
  };

  constructor(
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectModel(InventoryMovement.name)
    private inventoryMovementModel: Model<InventoryMovementDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Processes an inventory movement
   * @param movementDto - The DTO containing the inventory movement data
   * @returns The result of the movement operation
   * @throws NotFoundException if the inventory item is not found
   * @throws HttpException if there's insufficient stock or invalid operation
   */
  async processMovement(
    movementDto: InventoryMovementDto,
    user: string,
  ): Promise<{
    success: boolean;
    inventory: Inventory;
    newStock: number;
    message: string;
  }> {
    try {
      const inventory = await this.inventoryModel.findOne({
        productId: movementDto.productId,
      });

      if (!inventory) {
        throw new NotFoundException(`INVENTORY_NOT_FOUND: ${movementDto.productId}`);
      }

      const oldStock = inventory.stock;

      const strategy = this.movementStrategies[movementDto.type];

      if (!strategy) {
        throw new HttpException(
          `MOVEMENT_TYPE_NOT_SUPPORTED: ${movementDto.type}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const newStock = strategy(inventory, movementDto);

      inventory.stock = newStock;

      await inventory.save();

      const movement = new this.inventoryMovementModel({
        productId: movementDto.productId,
        warehouseId: movementDto.warehouseId || inventory.warehouseId,
        departmentId: movementDto.departmentId,
        type: movementDto.type,
        quantity: movementDto.quantity,
        reason: movementDto.reason,
        reference: movementDto.reference,
        batchNumber: movementDto.batchNumber,
        expirationDate: movementDto.expirationDate,
        performedBy: user,
      });

      await movement.save();

      this.eventEmitter.emit('inventory.stock.updated', {
        productId: movementDto.productId,
        oldStock,
        newStock,
        movementType: movementDto.type,
        quantity: movementDto.quantity,
        reference: movementDto.reference,
        performedBy: user,
      });

      if (inventory.minimumStockAlert && newStock <= inventory.minimumStockAlert) {
        this.eventEmitter.emit('inventory.low.stock', {
          productId: movementDto.productId,
          currentStock: newStock,
          minimumAlert: inventory.minimumStockAlert,
        });
      }

      return {
        success: true,
        inventory,
        newStock,
        message: `MOVEMENT_PROCESSED_SUCCESSFULLY: ${movementDto.type}, OLD_STOCK: ${oldStock}, NEW_STOCK: ${newStock}`,
      };
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
  /**
   * Strategy for IN movement
   */
  private handleInMovement(inventory: InventoryDocument, dto: InventoryMovementDto): number {
    return inventory.stock + dto.quantity;
  }

  /**
   * Strategy for OUT movement
   */
  private handleOutMovement(inventory: InventoryDocument, dto: InventoryMovementDto): number {
    if (inventory.stock < dto.quantity) {
      throw new HttpException(
        `INSUFFICIENT_STOCK_AVAILABLE: ${inventory.stock}, REQUESTED: ${dto.quantity}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return inventory.stock - dto.quantity;
  }

  /**
   * Strategy for ADJUSTMENT movement
   */
  private handleAdjustmentMovement(
    inventory: InventoryDocument,
    dto: InventoryMovementDto,
  ): number {
    throw new HttpException('NOT_IMPLEMENTED', HttpStatus.NOT_IMPLEMENTED);

    // Ajuste absoluto: establece el stock al valor indicado
    return dto.quantity;
  }

  /**
   * Strategy for TRANSFER movement
   */
  private handleTransferMovement(inventory: InventoryDocument, dto: InventoryMovementDto): number {
    throw new HttpException('NOT_IMPLEMENTED', HttpStatus.NOT_IMPLEMENTED);
    if (inventory.stock < dto.quantity) {
      throw new HttpException(
        `INSUFFICIENT_STOCK_AVAILABLE: ${inventory.stock}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return inventory.stock - dto.quantity;
  }

  /**
   * Strategy for EXPIRED movement
   */
  private handleExpiredMovement(inventory: InventoryDocument, dto: InventoryMovementDto): number {
    throw new HttpException('NOT_IMPLEMENTED', HttpStatus.NOT_IMPLEMENTED);
    if (inventory.stock < dto.quantity) {
      throw new HttpException(
        `CANNOT_MARK_AS_EXPIRED: ${dto.quantity}, AVAILABLE_STOCK: ${inventory.stock}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return inventory.stock - dto.quantity;
  }

  /**
   * Strategy for RETURN movement
   */
  private handleReturnMovement(inventory: InventoryDocument, dto: InventoryMovementDto): number {
    throw new HttpException('NOT_IMPLEMENTED', HttpStatus.NOT_IMPLEMENTED);

    return inventory.stock + dto.quantity;
  }
}
