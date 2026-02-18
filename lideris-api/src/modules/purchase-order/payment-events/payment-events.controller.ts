import { Body, Controller, Param, Post, Req, UsePipes, Version } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiBody, ApiResponse } from '@nestjs/swagger';
import { Request } from 'express';
import { Types } from 'mongoose';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';

import { CreatePaymentEventDtoSchema } from '../joiValidation';

import { CreatePaymentEventDto } from './create-payment-event.dto';
import { CreatePaymentEventService } from './create-payment-event.service';

@ApiTags('purchase-order')
@Controller('purchase-order')
export class PaymentEventsController {
  constructor(private readonly createPaymentEventService: CreatePaymentEventService) {}

  @Version('1')
  @Post(':purchaseOrderId/payment-events')
  @ApiOperation({
    summary: 'Create payment event for service-type purchase orders',
    description: `Creates a payment event for a purchase order that contains only services (not products).
    
**Important**: This endpoint only works for purchase orders where ALL items are of type 'service'.

**Flow**:
1. Validates the purchase order exists and is in a valid state
2. Validates the order contains only service items
3. Validates the payment amount against pending balance
4. Creates the payment event with auto-generated event number and invoice number
5. Automatically creates the associated payment record (PaymentRecords)
6. Updates the order's payment totals

**Allowed Purchase Order States**: approved, delivered, partiallyReceived, received, gestioned`,
  })
  @ApiParam({
    name: 'purchaseOrderId',
    description: 'MongoDB ObjectId of the purchase order',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 201,
    description: 'Payment event and associated payment record created successfully',
    schema: {
      type: 'string',
      example: 'EVENT_AND_PAYMENT_CREATED_SUCCESSFULLY',
    },
  })
  @ApiResponse({
    status: 400,
    description: `Bad Request. Possible error codes:

**Order Type Validation**:
- \`PURCHASE_ORDER_NOT_SERVICE\`: Order contains product items (only service-type items allowed)

**Order State Validation**:
- \`PURCHASE_ORDER_CANCELLED\`: Order has been cancelled
- \`PURCHASE_ORDER_REJECTED\`: Order has been rejected
- \`PURCHASE_ORDER_NOT_APPROVED\`: Order is not in an allowed state
- \`PURCHASE_ORDER_NO_SUPPLIER\`: Order has no selected supplier
- \`ORDER_ALREADY_FULLY_PAID\`: Order has already been fully paid
- \`SUPPLIER_NO_BANK_INFO\`: Supplier does not have bank information configured

**Amount Validation**:
- \`AMOUNT_MUST_BE_POSITIVE\`: Amount must be greater than 0
- \`AMOUNT_EXCEEDS_ORDER_TOTAL\`: Amount exceeds the total order amount
- \`AMOUNT_EXCEEDS_PENDING_PAYMENT\`: Amount exceeds remaining pending payment

**Invoice Validation**:
- \`INVOICE_REQUIRED\`: Invoice object is required
- \`INVOICE_NUMBER_REQUIRED\`: Invoice number is required
- \`INVOICE_DOCUMENT_REQUIRED\`: Invoice document URL is required
- \`INVOICE_NUMBER_ALREADY_EXISTS\`: Invoice number already exists in this order
- \`INVOICE_DATE_CANNOT_BE_FUTURE\`: Invoice date cannot be in the future

**Due Date Validation**:
- \`DUE_DATE_REQUIRED\`: Due date is required
- \`DUE_DATE_BEFORE_INVOICE_DATE\`: Due date cannot be before invoice date
- \`DUE_DATE_CANNOT_BE_PAST\`: Due date cannot be a past date`,
  })
  @ApiResponse({
    status: 404,
    description: `Not Found. Possible error codes:
- \`PURCHASE_ORDER_NOT_FOUND\`: The specified purchase order does not exist
- \`SUPPLIER_NOT_FOUND\`: The supplier associated with the order was not found`,
  })
  @ApiBody({
    type: CreatePaymentEventDto,
    description: 'Payment event data with invoice information',
    examples: {
      full_payment: {
        summary: 'Full payment',
        description: 'Create event for the full order amount',
        value: {
          amount: 11900000,
          dueDate: '2026-02-15',
          invoice: {
            invoiceDate: '2026-01-20',
            documentUrl: 'https://storage.example.com/invoice-001234.pdf',
            documentName: 'Invoice-001234.pdf',
          },
          notes: 'Full payment as per contract',
        },
      },
      partial_payment: {
        summary: 'Partial payment (installment)',
        description: 'Create event for a partial payment / first installment',
        value: {
          amount: 5000000,
          dueDate: '2026-02-15',
          invoice: {
            invoiceDate: '2026-01-20',
            documentUrl: 'https://storage.example.com/invoice-001234.pdf',
            documentName: 'Invoice-001234.pdf',
          },
          notes: 'First installment - 50% of total',
        },
      },
    },
  })
  @UsePipes(new JoiValidationPipe(CreatePaymentEventDtoSchema))
  async createPaymentEvent(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() dto: CreatePaymentEventDto,
    @Req() req: Request,
  ) {
    const userId = (req as any).user?._id as Types.ObjectId;

    return this.createPaymentEventService.execute(purchaseOrderId, dto, userId);
  }
}
