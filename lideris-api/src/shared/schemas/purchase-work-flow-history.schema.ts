import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HistoryEntityType, HistoryType, HistoryStatus } from '@shared/enum/generic.enum';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { User } from './user.schema';

export type PurchaseWorkflowHistoryDocument = HydratedDocument<PurchaseWorkflowHistory>;

@Schema({
  timestamps: true,
  collection: 'purchase_workflow_histories',
})
export class PurchaseWorkflowHistory {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  entityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: HistoryEntityType })
  entityType: HistoryEntityType;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, required: true })
  type: HistoryType;

  @Prop({ type: String, required: true })
  status: HistoryStatus;

  @Prop({ type: String, required: true })
  event: string;

  @Prop({ type: Date, required: true })
  timestamp: Date;
}

export const PurchaseWorkflowHistorySchema = SchemaFactory.createForClass(PurchaseWorkflowHistory);
