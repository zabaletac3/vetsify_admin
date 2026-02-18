import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { PermissionAction } from '@shared/enum/permission.enum';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

import { Parents } from './parents.schema';

export type PermissionDocument = HydratedDocument<Permission>;

@Schema({
  timestamps: true,
  collection: 'permissions',
})
export class Permission {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  companyId: Types.ObjectId;

  @ApiProperty({ enum: PermissionAction, required: true, example: PermissionAction.CREATE })
  @Prop({ type: String, enum: PermissionAction, required: true })
  action: PermissionAction;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, required: false, ref: Parents.name })
  parentId: Types.ObjectId;

  @ApiProperty({ type: String, required: false, example: 'Permission to create users' })
  @Prop({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
PermissionSchema.index({ companyId: 1, action: 1, parentId: 1 }, { unique: true });
