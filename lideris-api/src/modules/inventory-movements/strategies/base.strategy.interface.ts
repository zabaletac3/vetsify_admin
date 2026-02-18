import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';

export interface MovementStrategy {
  apply(movement: InventoryMovementDto) /* : Promise<void> */;
}
