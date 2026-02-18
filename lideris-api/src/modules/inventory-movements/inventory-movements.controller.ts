import { Body, Controller, Post, UsePipes, Version } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';

import { inventoryMovementSchema } from './joiValidation';
import { InventoryMovementsService } from './inventory-movements.service';

@ApiTags('inventory')
@Controller('inventory-movements')
export class InventoryMovementsController {
  constructor(private readonly inventoryMovementsService: InventoryMovementsService) {}

  @ApiOperation({ summary: 'Process inventory movement' })
  @Version('1')
  @UsePipes(new JoiValidationPipe(inventoryMovementSchema))
  @Post()
  async processInventoryMovement(@Body() inventoryMovementDto: InventoryMovementDto) {
    // return this.inventoryMovementsService.proccess(inventoryMovementDto);
    return this.inventoryMovementsService.proccessOut(inventoryMovementDto);
  }
}
