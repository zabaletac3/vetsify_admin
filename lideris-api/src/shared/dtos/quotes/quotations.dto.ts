import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { ItemType, QuotationStatus } from '@shared/enum/quotations.enum';
import { Quotation } from '@shared/schemas/quotation.schema';
import { Types } from 'mongoose';

import { SearchDto } from '../search.dto';

export class CreateQuotationDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  companyId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  prePurchaseOrderId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  supplierId: string;
}

export class AddItemDto {
  @ApiProperty({ type: String, required: true, enum: AddOrRemoveQuery })
  action: AddOrRemoveQuery;

  @ApiProperty({ type: String, required: true, enum: ItemType })
  type: ItemType;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  itemId: string;

  @ApiProperty({ type: Number, required: true, example: 10000 })
  unitPrice: number;

  @ApiProperty({ type: Number, required: true, example: 1 })
  quantity: number;
}

export class ItemDto {
  @ApiProperty({ type: String, required: true, enum: ItemType })
  type: ItemType;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  itemId: string;

  @ApiProperty({ type: Number, required: true, example: 1 })
  quantity: number;

  @ApiProperty({ type: Number, required: true, example: 10000 })
  unitPrice: number;

  @ApiProperty({ type: Number, required: false, example: 10 })
  taxRate?: number;
}

export class AddOrRemoveDocumentUrlDto {
  @ApiProperty({ type: String, required: true, enum: AddOrRemoveQuery })
  action: AddOrRemoveQuery;

  @ApiProperty({ type: [String], required: true, example: [new Types.ObjectId()] })
  documentUrl: Types.ObjectId[];
}

export class UpdateItemQuantitiesDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  itemId: string;

  @ApiProperty({ type: Number, required: true, example: 1 })
  quantity: number;

  @ApiProperty({ type: Number, required: false, example: 1 })
  unitPrice?: number;
}

export class itemsQuotation {
  type: 'product' | 'service';
  itemId: string;
  quantity: number;
  pendingApproval?: number;
}

export class QueryQuotationDto extends SearchDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  companyId?: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  prePurchaseOrderId?: string;

  @ApiProperty({ type: String, required: false, enum: QuotationStatus })
  status?: QuotationStatus;
}

export class UpdateQuotationDto extends PartialType(
  OmitType(Quotation, [
    'createdBy',
    'serial',
    'approvalDate',
    'approvalBy',
    'items',
    'createdBy',
    'summary',
    'deletedAt',
    'rejectionDate',
    'rejectionBy',
  ] as const),
) {
  @ApiProperty({
    type: [AddItemDto],
    required: false,
    example: [
      {
        type: ItemType.PRODUCT,
        itemId: new Types.ObjectId(),
        unitPrice: 10000,
        quantity: 1,
      },
    ],
  })
  addOrRemoveItems: AddItemDto[];

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        itemId: { type: 'string' },
        taxRate: { type: 'number' },
      },
    },
    required: false,
    example: [
      {
        itemId: new Types.ObjectId(),
        taxRate: 10,
      },
    ],
  })
  updateItemTaxes?: {
    itemId: string;
    taxRate: number;
  }[];

  @ApiProperty({
    type: [AddOrRemoveDocumentUrlDto],
    required: false,
    example: [{ action: AddOrRemoveQuery.ADD, documentUrl: new Types.ObjectId() }],
  })
  addOrRemoveDocumentUrls?: AddOrRemoveDocumentUrlDto[];

  @ApiProperty({
    type: [UpdateItemQuantitiesDto],
    required: false,
    example: [{ itemId: new Types.ObjectId(), quantity: 1, unitPrice: 10000 }],
  })
  updateItemQuantities?: UpdateItemQuantitiesDto[];

  @ApiProperty({ type: Boolean, required: false })
  isContract?: boolean;

  @ApiProperty({ type: Date, required: false })
  initContractDate?: Date;

  @ApiProperty({ type: Date, required: false })
  endContractDate?: Date;
}

export class ApproveQuotationDto {
  @ApiProperty({
    type: String,
    required: true,
    enum: QuotationStatus,
    example: QuotationStatus.APPROVED,
  })
  status: QuotationStatus.APPROVED;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Selected quotation is the best option for the service',
  })
  justificationForApproval?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Selected quotation is the bes option for the service',
  })
  insufficientQuotesJustification: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    default: false,
    description: 'If true, creates a consolidated order for the parent company (if exists)',
    example: true,
  })
  createConsolidatedOrder?: boolean;
}

export class HandleRequestReviewDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  quotationId: string;

  @ApiProperty({
    type: String,
    required: true,
    enum: [QuotationStatus.REQUEST_REVIEW, QuotationStatus.REQUEST_REVIEW_DONE],
  })
  action: QuotationStatus.REQUEST_REVIEW | QuotationStatus.REQUEST_REVIEW_DONE;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Selected quotation is the best option for the service',
  })
  justificationForRequestReview?: string;
}
