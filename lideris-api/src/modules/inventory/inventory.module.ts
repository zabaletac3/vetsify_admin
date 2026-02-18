import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '@shared/schemas/product.schema';
import { InventoryLots, InventoryLotsSchema } from '@shared/schemas/inventory-lots.schema';

import { UsersModule } from '../users/users.module';
import {
  Inventory,
  InventoryMovementSchema,
  InventoryMovement,
  InventorySchema,
} from '../../shared/schemas/inventory.schema';

import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { InventoryMovementService } from './inventory-movement.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Inventory.name, schema: InventorySchema },
      { name: Product.name, schema: ProductSchema },
      { name: InventoryMovement.name, schema: InventoryMovementSchema },
      { name: InventoryLots.name, schema: InventoryLotsSchema },
    ]),
    UsersModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryMovementService],
  exports: [InventoryService, InventoryMovementService],
})
export class InventoryModule {}
