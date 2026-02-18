import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { EntityType } from '@shared/enum/generic.enum';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({
  timestamps: true,
  collection: 'audit_logs',
})
export class AuditLog {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  entityId: Types.ObjectId;

  @ApiProperty({ type: String, enum: EntityType, required: true })
  @Prop({ type: String, enum: EntityType, required: true })
  entityType: EntityType;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  action: string; // Acción realizada, por ejemplo: 'created', 'updated', 'statusChanged'

  @ApiProperty({ type: SchemaTypes.Mixed, required: true })
  @Prop({ type: SchemaTypes.Mixed, required: true })
  changes: any; // Cambios realizados: qué campos se modificaron y sus valores anteriores/nuevos

  @ApiProperty({ type: Date, required: true })
  @Prop({ type: Date, required: true })
  timestamp: Date;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'User', required: true })
  changedBy: Types.ObjectId;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  comments?: string;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ entityId: 1, entityType: 1 });
AuditLogSchema.index({ changedBy: 1, timestamp: -1 });
