import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { PurchaseItemType, PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { LevelOfPriority } from '@shared/enum/generic.enum';

import { Company } from './company.schema';
import { Document } from './document.schema';

export type PurchaseRequestDocument = HydratedDocument<PurchaseRequest>;

@Schema({ _id: true })
export class Evidence {
  @ApiProperty({ enum: ['video', 'image', 'url', 'document'], required: true })
  @Prop({ type: String, enum: ['video', 'image', 'url', 'document'], required: true })
  type: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  fileUrl?: string;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Document.name, required: false })
  documentId: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  timestamp: Date;

  @Prop({ type: SchemaTypes.ObjectId, required: false, default: new Types.ObjectId() })
  _id?: Types.ObjectId;
}

@Schema({ _id: true })
export class ItemPurchase {
  @ApiProperty({
    type: String,
    required: false,
    enum: PurchaseItemType,
    example: PurchaseItemType.service,
  })
  @Prop({
    type: String,
    required: false,
    enum: PurchaseItemType,
    example: PurchaseItemType.service,
  })
  type: PurchaseItemType;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'services', required: false })
  idService?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'products', required: false })
  idProduct?: Types.ObjectId;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true, default: 1 })
  quantity: number;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false, default: 0 })
  quantityAttended?: number;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  quantityApproved?: number;

  @ApiProperty({ type: Number, required: false })
  @Prop({ type: Number, required: false })
  pendingApproval?: number;

  @ApiProperty({ type: [Types.ObjectId], required: false })
  @Prop({ type: [SchemaTypes.ObjectId], required: false })
  purchaseOrderIds?: Types.ObjectId[];

  @Prop({ type: SchemaTypes.ObjectId, required: false, default: new Types.ObjectId() })
  _id?: Types.ObjectId;
}

@Schema({ _id: false })
export class Contract {
  @Prop({ type: String, required: false })
  contractId?: string;

  @ApiProperty({ type: Object, required: false })
  @Prop({
    type: Object,
    required: false,
    example: [
      { name: 'CONTRACT', url: 'https://example.com', type: 'pdf' },
      { name: 'RUT', url: 'https://example.com', type: 'pdf' },
      { name: 'SARLAFT', url: 'https://example.com', type: 'pdf' },
    ],
  })
  attachments?: Record<string, string>[];

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  initDate?: Date;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  endDate?: Date;
}

@Schema({
  timestamps: true,
  collection: 'purchase_requests',
})
export class PurchaseRequest {
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  title: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({ type: [ItemPurchase], required: true })
  @Prop({ type: [ItemPurchase], required: true, default: [] })
  items: ItemPurchase[];

  @ApiProperty({
    type: String,
    enum: PurchaseRequestStatus,
    default: PurchaseRequestStatus.new,
    required: true,
  })
  @Prop({
    type: String,
    enum: PurchaseRequestStatus,
    required: true,
    default: PurchaseRequestStatus.new,
  })
  status: PurchaseRequestStatus;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  partiallyApprovedBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  requestBy: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Department', required: true })
  department: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Area', required: true })
  area: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  approvedBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  rejectedBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  returnedToCorrectionBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String })
  rejectionReason?: string;

  @ApiProperty({ type: [Evidence], required: false })
  @Prop({ type: [Evidence], required: false, default: [] })
  evidences: Evidence[];

  @ApiProperty({ type: Boolean, default: false })
  @Prop({ type: Boolean, default: false })
  isUrgent: boolean;

  @ApiProperty({ type: String, enum: LevelOfPriority, required: false })
  @Prop({
    type: String,
    enum: LevelOfPriority,
    required: false,
    default: LevelOfPriority.low,
  })
  priority: LevelOfPriority;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Reason for rejection of the purchase request',
  })
  @Prop({ type: String, required: false })
  lastReasonRejection?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Reason for cancellation of the purchase request',
  })
  @Prop({ type: String, required: false })
  cancelledReason?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Reason for correction of the purchase request',
  })
  @Prop({ type: String, required: false })
  requestCorrection?: string;

  @ApiProperty({ type: Boolean, default: false })
  @Prop({ type: Boolean, default: false })
  hasContract: boolean;

  @ApiProperty({
    type: Boolean,
    default: false,
    example: false,
    description: 'Indicates if the purchase request is a contract extension',
  })
  @Prop({ type: Boolean, default: false })
  isContractExtension: boolean;

  @ApiProperty({
    type: Contract,
    required: false,
    example: {
      attachments: [
        {
          name: 'CONTRACT',
          url: 'https://example.com/contract.pdf',
          type: 'pdf',
          expiredDate: '2026-12-31T23:59:59.999Z',
        },
        {
          name: 'RUT',
          url: 'https://example.com/rut.pdf',
          type: 'pdf',
          expiredDate: '2026-12-31T23:59:59.999Z',
        },
        {
          name: 'SARLAFT',
          url: 'https://example.com/sarlaft.pdf',
          type: 'pdf',
          expiredDate: '2026-12-31T23:59:59.999Z',
        },
      ],
      initDate: '2026-01-01T00:00:00.000Z',
      endDate: '2026-12-31T23:59:59.999Z',
    },
  })
  @Prop({ type: Contract, required: false })
  contract?: Contract;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'PurchaseOrder', required: false })
  previousPurchaseOrderId?: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  orderCreated?: boolean;

  @Prop({ type: Date, required: false })
  orderCreatedDate?: Date;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  stockedBy?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  requestReviewBy?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Quotation', required: false })
  quotationRequestReview?: Types.ObjectId;

  @Prop({ type: String, required: false })
  requestReviewJustification?: string;

  @Prop({ type: Date, required: false })
  createdAt?: Date;
}

export const PurchaseRequestSchema = SchemaFactory.createForClass(PurchaseRequest);

PurchaseRequestSchema.index({ requestBy: 1, status: 1 });

PurchaseRequestSchema.index({
  company: 1,
  deletedAt: 1,
  createdAt: -1,
});

PurchaseRequestSchema.index({
  company: 1,
  deletedAt: 1,
  status: 1,
  createdAt: -1,
});

PurchaseRequestSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `PR-${suffix}${random}`;
  }
  next();
});
