import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderDeliveryAction } from '@shared/enum/purchase-order.enum';
import { Types } from 'mongoose';

import { DeliverOrderDto } from './deliver-order.dto';
import { VerifyOtpDeliveryDto } from './verify-otp-delivery.dto';
import { CancelOrderDto } from './cancel-order.dto';
import { RescheduleDeliveryDto } from './reschedule-delivery.dto';
import { DeliveryObservationsDto } from './delivery-observations.dto';

export class SupplierAuthorizationRequestDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId().toString() })
  supplierId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId().toString() })
  userId?: string;
}

export class PurchaseOrderDeliveryHandle {
  @ApiProperty({
    type: String,
    enum: PurchaseOrderDeliveryAction,
    required: true,
    description: 'Action to perform',
    example: 'deliver',
  })
  action: PurchaseOrderDeliveryAction;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Purchase order ID',
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
  })
  purchaseOrderId: string;

  @ApiProperty({
    type: DeliverOrderDto,
    required: false,
    description: 'Delivery order data',
    example: {
      items: [{ itemId: '60a9b3b3b3b3b3b3b3b3b3b3', quantity: 1 }],
      deliveryNotes: 'Delivery notes',
    },
  })
  deliverOrderDto?: DeliverOrderDto;

  @ApiProperty({
    type: VerifyOtpDeliveryDto,
    required: false,
    description: 'Verify OTP delivery data',
    example: {
      otpCode: '123456',
      finalNotes: 'Final notes',
      deliveryObservations: 'Delivery observations',
      evidenceUrls: ['https://example.com/image1.jpg', 'https://example.com/video1.mp4'],
    },
  })
  verifyOtpDeliveryDto?: VerifyOtpDeliveryDto;

  @ApiProperty({
    type: CancelOrderDto,
    required: false,
    description: 'Cancel order data',
    example: {
      cancellationReason: 'Cancellation reason',
      additionalObservations: 'Additional observations',
    },
  })
  cancelOrderDto?: CancelOrderDto;

  @ApiProperty({
    type: RescheduleDeliveryDto,
    required: false,
    description: 'Reschedule delivery data',
    example: {
      newEstimatedDelivery: '2025-01-01',
      additionalObservations: 'Additional observations',
    },
  })
  rescheduleDeliveryDto?: RescheduleDeliveryDto;

  @ApiProperty({
    type: DeliveryObservationsDto,
    required: false,
    description: 'Delivery observations data',
    example: {
      observations: 'Delivery observations',
      evidenceUrls: ['https://example.com/image1.jpg', 'https://example.com/video1.mp4'],
    },
  })
  deliveryObservationsDto?: DeliveryObservationsDto;
}
