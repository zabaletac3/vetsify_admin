import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Inventory,
  InventoryMovement,
  InventoryMovementSchema,
  InventorySchema,
} from '@shared/schemas/inventory.schema';
import { InventoryLots, InventoryLotsSchema } from '@shared/schemas/inventory-lots.schema';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { Warehouse, WarehouseSchema } from '@shared/schemas/warehouse.schema';

import { InventoryMovementsService } from './inventory-movements.service';
import { InventoryMovementsController } from './inventory-movements.controller';
import { InMovementStrategy } from './strategies/in-movement.strategy';
import { SharedImplementationsService } from './shared-implementations.service';
import { OutMovementStrategy } from './strategies/out-movement.strategy';
import { AdjustmentMovementStrategy } from './strategies/adjustment-movement.strategy';
import { MovementStrategyFactoryService } from './factory/movement-strategy-factory.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
      { name: InventoryLots.name, schema: InventoryLotsSchema },
      { name: Inventory.name, schema: InventorySchema },
      { name: Product.name, schema: ProductSchema },
      { name: Warehouse.name, schema: WarehouseSchema },
    ]),
  ],
  controllers: [InventoryMovementsController],
  providers: [
    InventoryMovementsService,
    InMovementStrategy,
    SharedImplementationsService,
    OutMovementStrategy,
    AdjustmentMovementStrategy,
    MovementStrategyFactoryService,
  ],
})
export class InventoryMovementsModule {}
