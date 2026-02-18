import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type HistoryUserLogAuditDocument = HydratedDocument<HistoryUserLogAudit>;

@Schema({ _id: false })
export class ChangeBy {
  @Prop({ type: Types.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  userRole: string;
}

@Schema({ _id: false })
export class DocumentAffected {
  @Prop({ required: true })
  collectionName: string;

  @Prop({ type: Types.ObjectId, required: true })
  collectionKey: Types.ObjectId;

  @Prop({ type: Object })
  oldData: any;

  @Prop({ type: Object })
  newData: any;

  @Prop({ type: [String], default: [] })
  removeData: string[];

  @Prop({ type: [Object], default: [] })
  truncateData: any[];
}

@Schema({ collection: 'history_user_log_audits', timestamps: true })
export class HistoryUserLogAudit {
  @Prop({ type: ChangeBy, required: true })
  changeBy: ChangeBy;

  @Prop({ required: true })
  operationType: string;

  @Prop({ type: DocumentAffected, required: true })
  documentAffected: DocumentAffected;

  @Prop({ required: true })
  affectedTime: Date;
}

export const HistoryUserLogAuditSchema = SchemaFactory.createForClass(HistoryUserLogAudit);
