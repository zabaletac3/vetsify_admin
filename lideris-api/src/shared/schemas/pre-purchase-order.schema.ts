import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { LevelOfPriority } from '@shared/enum/generic.enum';

import { PrePurchaseOrderStatus } from '../enum/pre-purchase-order.enum';

import { Evidence, ItemPurchase, PurchaseRequest } from './purchase-request.schema';
import { Company } from './company.schema';
import { Area } from './area.schema';
import { Department } from './deparment.schema';
import { Quotation } from './quotation.schema';

export type PrePurchaseOrderDocument = HydratedDocument<PrePurchaseOrder>;

@Schema({
  timestamps: true,
  collection: 'pre_purchase_orders',
})
export class PrePurchaseOrder {
  @Prop({ type: String, required: false })
  serial?: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: PurchaseRequest.name, required: true })
  purchaseRequestId: Types.ObjectId;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: PurchaseRequest.name, required: false })
  purchaseRequestsIds?: Types.ObjectId[];

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Area.name, required: true })
  areaId: Types.ObjectId;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Area.name, required: false })
  areaIds?: Types.ObjectId[];

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: true })
  departmentId: Types.ObjectId;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Department.name, required: false })
  departmentIds?: Types.ObjectId[];

  @ApiProperty({ type: String, required: true, example: 'Title' })
  @Prop({ type: String, required: true })
  title: string;

  @ApiProperty({ type: String, required: false, example: 'Description' })
  @Prop({ type: String, required: false })
  description: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  userResponsibleId: Types.ObjectId;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'User', required: false })
  userResponsibleIds?: Types.ObjectId[];

  @ApiProperty({ type: [ItemPurchase], required: true })
  @Prop({ type: [ItemPurchase], required: true, default: [] })
  items: ItemPurchase[];

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'User' }], required: false })
  approvalsBy: Types.ObjectId[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  requestBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: false })
  requestByIds?: Types.ObjectId[];

  @ApiProperty({ type: [Evidence], required: false })
  @Prop({ type: [Evidence], required: false, default: [] })
  evidences: Evidence[];

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false, enum: LevelOfPriority })
  priority: LevelOfPriority;

  @ApiProperty({
    enum: PrePurchaseOrderStatus,
    required: true,
    example: PrePurchaseOrderStatus.NOT_QUOTED,
    description: 'Estado de la pre-orden de compra',
  })
  @Prop({
    type: String,
    enum: PrePurchaseOrderStatus,
    required: true,
    default: PrePurchaseOrderStatus.NOT_QUOTED,
  })
  status: PrePurchaseOrderStatus;

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId()],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Quotation.name, default: [], required: false })
  quotationIds: Types.ObjectId[];

  @Prop({ type: [SchemaTypes.ObjectId], ref: 'PurchaseWorkflowHistory', default: [] })
  history: Types.ObjectId[];

  @ApiProperty({ type: [String], required: false })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Document', required: false })
  documentUrls: Types.ObjectId[];

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  hasQuotationIncomplete: boolean;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  wasConsolidated: boolean;
}

export const PrePurchaseOrderSchema = SchemaFactory.createForClass(PrePurchaseOrder);

PrePurchaseOrderSchema.index({
  companyId: 1,
  purchaseRequestId: 1,
});

PrePurchaseOrderSchema.pre('save', function (next) {
  if (!this.serial) {
    const suffix = this._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    this.serial = `POC-${suffix}${random}`;
  }
  next();
});
