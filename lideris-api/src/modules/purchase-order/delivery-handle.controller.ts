import { Body, Controller, Post, Req, UsePipes, Version } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { PurchaseOrderDeliveryHandle } from '@shared/dtos/purchase-order/purchase-order.dtos';

import { DeliveryHandleService } from './delivery-handle.service';
import { PurchaseOrderDeliveryHandleSchema } from './joiValidation';

@ApiTags('purchase-order')
@Controller('purchase-order')
export class DeliveryHandleController {
  constructor(private readonly deliveryHandleService: DeliveryHandleService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Handle delivery',
    description:
      'Handles the delivery of a purchase order:\n' +
      '- When action is `init-delivery`, `deliverOrderDto` is required.\n' +
      '- When action is `complete-delivery`, `verifyOtpDeliveryDto` is required.\n' +
      '- When action is `reject`, `cancelOrderDto` is required.\n' +
      '- When action is `reschedule`, `rescheduleDeliveryDto` is required.\n' +
      '- When action is `update-delivery-observations`, `deliveryObservationsDto` is required.',
  })
  @ApiResponse({
    status: 200,
    description:
      '✅ Successful response depending on action:\n' +
      '- `init-delivery`: Returns OTP code, expiry, and items to deliver\n' +
      '- `complete-delivery`: Returns delivery confirmation info\n' +
      '- `upload-evidence`: Returns evidence upload confirmation\n' +
      '- `reject`: Returns updated purchase order (cancelled)\n' +
      '- `reschedule`: Returns updated purchase order (rescheduled)\n' +
      '- `update-delivery-observations`: Returns updated purchase order (delivery observations updated)',
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '**For `init-delivery`:**\n' +
      '- Order is not in "received" status\n' +
      '- Item not found in purchase order\n' +
      '- Quantity exceeds order quantity\n\n' +
      '**For `complete-delivery`:**\n' +
      '- OTP not initiated\n' +
      '- OTP expired\n' +
      '- Invalid OTP code\n\n' +
      '**For `reject`:**\n' +
      '- Already delivered\n' +
      '- Already cancelled\n\n' +
      '**For `reschedule`:**\n' +
      '- Already delivered or cancelled\n\n' +
      '**For `update-delivery-observations`:**\n' +
      '- Delivery not initiated',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Purchase order with given ID was not found',
  })
  @ApiResponse({
    status: 422,
    description: '❌ Unprocessable Entity – Unknown action passed in the request',
  })
  @UsePipes(new JoiValidationPipe(PurchaseOrderDeliveryHandleSchema))
  @Post('handle-delivery')
  async handleDelivery(
    @Body() purchaseOrderDeliveryHandle: PurchaseOrderDeliveryHandle,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.deliveryHandleService.handleDelivery(purchaseOrderDeliveryHandle, req.user._id);
  }
}
