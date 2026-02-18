import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { PaymentType, PaymentMethod, ItemType } from '@shared/enum/quotations.enum';

export class CreatePurchaseOrderItemDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Item ID (Product or Service)',
    example: '507f1f77bcf86cd799439011',
  })
  itemId: string;

  @ApiProperty({
    type: String,
    required: true,
    enum: ItemType,
    description: 'Item type (product or service)',
    example: ItemType.PRODUCT,
  })
  itemType: ItemType;

  @ApiProperty({
    type: Number,
    required: true,
    description: 'Requested quantity',
    example: 10,
    minimum: 1,
  })
  quantity: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Unit price (optional, obtained from item if not provided)',
    example: 150000,
  })
  unitPrice?: number;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Custom tax rate (optional)',
    example: 19,
    minimum: 0,
    maximum: 100,
  })
  taxRate?: number;
}

export class CreatePurchaseOrderDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Company ID',
    example: '507f1f77bcf86cd799439011',
  })
  companyId: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Related purchase request ID (optional)',
    example: '507f1f77bcf86cd799439012',
  })
  purchaseRequestId: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Related pre purchase order ID',
    example: '507f1f77bcf86cd799439012',
  })
  prePurchaseOrderId: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Related quotation ID (optional)',
    example: '507f1f77bcf86cd799439013',
  })
  quotationId?: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Selected supplier ID',
    example: '507f1f77bcf86cd799439014',
  })
  selectedSupplierId: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Responsible department ID',
    example: '507f1f77bcf86cd799439015',
  })
  responsibleDepartment: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Requesting area ID',
  })
  areaId?: string;

  @ApiProperty({
    type: [CreatePurchaseOrderItemDto],
    required: true,
    description:
      'List of items with only ID, type and quantity - the snapshot is created automatically',
  })
  items: CreatePurchaseOrderItemDto[];

  @ApiProperty({
    enum: Currency,
    required: false,
    default: Currency.COP,
    description: 'Currency of the order',
  })
  currency?: Currency;

  @ApiProperty({
    type: String,
    required: false,
    enum: PaymentMethod,
    example: PaymentMethod.CASH,
    description: 'Payment method',
  })
  paymentMethod?: PaymentMethod;

  @ApiProperty({
    type: String,
    required: false,
    enum: PaymentType,
    example: PaymentType.CASH,
    description: 'Payment type',
  })
  paymentType?: PaymentType;

  @ApiProperty({
    type: Number,
    required: false,
    example: 30,
    description: 'Credit days (required if paymentType is CREDIT)',
    minimum: 1,
  })
  creditDays?: number;

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
    description: 'Scheduled payment date',
  })
  paymentDate?: Date;

  @ApiProperty({
    enum: PurchaseOrderStatus,
    required: false,
    default: PurchaseOrderStatus.new,
    description: 'Initial status of the order',
  })
  status?: PurchaseOrderStatus;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'IDs of users who must sign the order',
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
  })
  signatureBy?: string[];

  @ApiProperty({
    type: String,
    required: false,
    description: 'Payment terms (free text)',
    example: 'Payment on delivery',
  })
  paymentTerms?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Estimated delivery date',
    example: new Date(),
  })
  estimatedDelivery?: Date;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Calle 123 #45-67, Barranquilla',
    description: 'Delivery address',
  })
  deliveryAddress?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Deliver on office hours',
    description: 'Additional terms and conditions',
  })
  additionalTermsAndConditions?: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    default: false,
    description: 'Whether the order requires prior analysis',
  })
  requiresAnalysis?: boolean;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Budget amount for the order',
    example: 5000000,
  })
  budgetAmount?: number;

  @ApiProperty({
    type: String,
    enum: LevelOfPriority,
    required: false,
    default: LevelOfPriority.low,
    description: 'Priority level of the order',
  })
  priority?: LevelOfPriority;

  @ApiProperty({
    type: Number,
    required: false,
    description: 'Shipping cost (optional, default 0)',
    example: 50000,
    minimum: 0,
  })
  shippingCost?: number;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'IDs of payment support documents',
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
  })
  paymentSupportDocuments?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description: 'IDs of payment support documents',
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
  })
  documentUrls?: string[];
}
