import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { InventoryLots, InventoryLotsDocument } from '@shared/schemas/inventory-lots.schema';
import {
  Inventory,
  InventoryDocument,
  InventoryMovement,
  InventoryMovementDocument,
} from '@shared/schemas/inventory.schema';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Warehouse, WarehouseDocument } from '@shared/schemas/warehouse.schema';
import { Connection, Model, Types } from 'mongoose';

import { MovementType } from '../inventory/inventory.enum';

import { SharedImplementationsService } from './shared-implementations.service';
import { InMovementStrategy } from './strategies/in-movement.strategy';
import { MovementStrategyFactoryService } from './factory/movement-strategy-factory.service';

@Injectable()
export class InventoryMovementsService {
  constructor(
    @InjectModel(InventoryMovement.name)
    private inventoryMovementModel: Model<InventoryMovementDocument>,
    @InjectModel(InventoryLots.name)
    private inventoryLotsModel: Model<InventoryLotsDocument>,
    @InjectModel(Inventory.name)
    private inventoryModel: Model<InventoryDocument>,
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(Warehouse.name)
    private warehouseModel: Model<WarehouseDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly sharedImplementationsService: SharedImplementationsService,
    private readonly inMovementStrategyService: InMovementStrategy,
    private readonly movementStrategyFactory: MovementStrategyFactoryService,
  ) {}

  async proccess(inventoryMovementDto: InventoryMovementDto) {
    const strategy = await this.movementStrategyFactory.getStrategy(inventoryMovementDto.type);

    // return await strategy.apply(inventoryMovementDto);

    // if (inventoryMovementDto.type === MovementType.In) {
    //   return this.inMovementStrategyService.apply(inventoryMovementDto);
    // }
    // return this.proccessOut(inventoryMovementDto);
  }

  async proccessOut(inventoryMovementDto: InventoryMovementDto) {}
}
