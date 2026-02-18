import { Controller, Get, Post, Body, Param, Version, UsePipes, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { CreateInventoryDto } from '@shared/dtos/inventory/create-inventory.dto';
import { UpdateInventoryDto } from '@shared/dtos/inventory/update-inventory.dto';
import { InventoryMovementDto } from '@shared/dtos/inventory/inventory-movement.dto';
import { FilterMovementDto } from '@shared/dtos/inventory/filter-movement.dto';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';

import { Inventory, InventoryMovement } from '../../shared/schemas/inventory.schema';

import { InventoryService } from './inventory.service';
import { inventoryMovementSchema } from './joiValidation';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // @Version('1')
  // @ApiOperation({ summary: 'Create a new inventory item' })
  // @ApiOkResponse({
  //   status: 201,
  //   description: 'The inventory item has been successfully created.',
  //   type: Inventory,
  // })
  // @Post()
  // create(@Body() createInventoryDto: CreateInventoryDto) {
  //   return this.inventoryService.create(createInventoryDto);
  // }

  @Version('1')
  @ApiOperation({ summary: 'Process an inventory movement' })
  @ApiOkResponse({
    status: 200,
    description: 'The inventory movement has been successfully processed.',
    type: Inventory,
  })
  @UsePipes(new JoiValidationPipe(inventoryMovementSchema))
  @Post('movement')
  processMovement(@Body() inventoryMovementDto: InventoryMovementDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.inventoryService.processMovement(inventoryMovementDto, user.id);
  }

  // @Version('1')
  // @ApiOperation({ summary: 'Get all inventory items' })
  // @ApiOkResponse({
  //   status: 200,
  //   description: 'Returns all inventory items.',
  //   type: [Inventory],
  // })
  // @Get()
  // findAll() {
  //   return this.inventoryService.findAll();
  // }

  // @Version('1')
  // @ApiOperation({ summary: 'Get an inventory item by ID' })
  // @ApiOkResponse({
  //   status: 200,
  //   description: 'Returns the inventory item with the specified ID.',
  //   type: Inventory,
  // })
  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.inventoryService.findOne(id);
  // }

  @Version('1')
  @ApiOperation({ summary: 'Get an inventory item by product ID' })
  @ApiOkResponse({
    status: 200,
    description: 'Returns the inventory item with the specified product ID.',
    type: Inventory,
  })
  @Get('product/:id')
  findByProductId(@Param('id') id: string) {
    return this.inventoryService.findByProductId(id);
  }

  @Version('1')
  @ApiOperation({ summary: 'Get all movements by product ID' })
  @ApiOkResponse({
    status: 200,
    description: 'Returns all movements by product ID.',
    type: [InventoryMovement],
  })
  @Post('product/:id/movements')
  findMovementsByProductId(
    @Param('id') id: string,
    @Body() filterMovementDto: FilterMovementDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.inventoryService.getMovementsByProductId(id, filterMovementDto, pagination);
  }

  // @Version('1')
  // @ApiOkResponse({
  //   status: 200,
  //   description: 'The inventory item has been successfully updated.',
  //   type: Inventory,
  // })
  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateInventoryDto: UpdateInventoryDto) {
  //   return this.inventoryService.update(id, updateInventoryDto);
  // }

  // @Version('1')
  // @ApiOperation({ summary: 'Delete an inventory item' })
  // @ApiOkResponse({
  //   status: 200,
  //   description: 'The inventory item has been successfully deleted.',
  // })
  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.inventoryService.remove(id);
  // }
}
