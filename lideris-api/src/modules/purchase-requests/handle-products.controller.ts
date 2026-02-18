import { Body, Controller, Param, Post, Req, UsePipes, Version } from '@nestjs/common';
import { ApiOperation, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Inventory } from '@shared/schemas/inventory.schema';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';

import { inventoryMovementSchema } from '../inventory/joiValidation';

import { HandleProductsDto, HandleProductsService } from './handle-products.service';

@ApiTags('purchase-requests')
@Controller('purchase-requests')
export class HandleProductsController {
  constructor(private readonly handleProductsService: HandleProductsService) {}

  @Version('1')
  @ApiOperation({ summary: 'Process an inventory movement' })
  @ApiOkResponse({
    status: 200,
    description: 'The inventory movement has been successfully processed.',
    type: Inventory,
  })
  @UsePipes(new JoiValidationPipe(inventoryMovementSchema))
  @Post(':purchaseRequestId/handle-products')
  processMovement(
    @Param('purchaseRequestId') purchaseRequestId: string,
    @Body() handleProductsDto: HandleProductsDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.handleProductsService.processMovement(
      purchaseRequestId,
      handleProductsDto,
      user.id,
    );
  }
}
