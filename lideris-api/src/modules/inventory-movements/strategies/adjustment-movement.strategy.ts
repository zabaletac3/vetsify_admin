import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';
import {
  InventoryMovement,
  InventoryMovementDocument,
  Inventory,
  InventoryDocument,
} from '@shared/schemas/inventory.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Model, Connection } from 'mongoose';
import { MovementType } from 'src/modules/inventory/inventory.enum';

import { SharedImplementationsService } from '../shared-implementations.service';

@Injectable()
export class AdjustmentMovementStrategy {
  constructor(
    @InjectModel(InventoryMovement.name)
    private inventoryMovementModel: Model<InventoryMovementDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectConnection() private readonly connection: Connection,
    private sharedImplementationsService: SharedImplementationsService,
    private eventEmitter: EventEmitter2,
  ) {}

  async apply(inventoryMovementDto: InventoryMovementDto) {
    if (inventoryMovementDto.type !== MovementType.Adjustment) {
      throw new BadRequestException('Tipo de movimiento inválido');
    }

    // 2. Validar producto y bodega
    const product =
      await this.sharedImplementationsService.validateProductAndWarehouseExistence(
        inventoryMovementDto,
      );

    // 3. Validar que haya stock suficiente (si es ajuste negativo)
    const inventory = await this.inventoryModel.findOne({
      productId: inventoryMovementDto.productId,
      warehouseId: inventoryMovementDto.warehouseId,
      departmentId: inventoryMovementDto.departmentId,
    });

    if (!inventory) {
      throw new NotFoundException('Inventario no encontrado');
    }

    const isNegativeAdjustment = inventoryMovementDto.quantity < 0;

    if (isNegativeAdjustment && inventory.available < Math.abs(inventoryMovementDto.quantity)) {
      throw new BadRequestException('Ajuste negativo excede stock disponible');
    }

    // 4. Solo ahora emitimos el evento
    this.eventEmitter.emit('inventory.adjustment.movement', inventoryMovementDto);

    return {
      message: 'Ajuste iniciado correctamente',
    };
  }

  @OnEvent('inventory.adjustment.movement')
  async handleAdjustmentMovement(inventoryMovementDto: InventoryMovementDto) {
    const session = await this.connection.startSession();

    session.startTransaction();

    try {
      const lotsToUpdate: InventoryLotsDocument[] = [];

      const product = await this.productModel
        .findById(inventoryMovementDto.productId)
        .session(session);

      let inventory: InventoryDocument;

      if (product.requiresBatch && inventoryMovementDto.batchNumber) {
        // Ajuste por lote específico
        const lot = await this.inventoryLotsModel
          .findOne({
            productId: inventoryMovementDto.productId,
            batchNumber: inventoryMovementDto.batchNumber,
            warehouseId: inventoryMovementDto.warehouseId,
            departmentId: inventoryMovementDto.departmentId,
          })
          .session(session);

        if (!lot) {
          throw new NotFoundException('Lote no encontrado');
        }

        lot.quantity += inventoryMovementDto.quantity; // Puede ser positivo o negativo
        await lot.save({ session });
        lotsToUpdate.push(lot);
      } else {
        // Ajuste directo al stock general
        inventory = await this.inventoryModel
          .findOne({
            productId: inventoryMovementDto.productId,
            warehouseId: inventoryMovementDto.warehouseId,
            departmentId: inventoryMovementDto.departmentId,
          })
          .session(session);

        inventory.stock += inventoryMovementDto.quantity;
        inventory.available = inventory.stock - inventory.reserved;
        await inventory.save({ session });
      }

      // Registrar movimiento
      const movement = new this.inventoryMovementModel({
        ...inventoryMovementDto,
        movementDate: new Date(),
        performedBy: 'system',
      });

      await movement.save({ session });

      // Confirmar transacción
      await session.commitTransaction();

      return {
        success: true,
        movement: movement.toObject(),
        inventory: inventory?.toObject(),
        updatedLots: lotsToUpdate.map((l) => l.toObject()),
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }
}
