import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument } from 'mongoose';

export type ModulePermissionDocument = HydratedDocument<ModulePermission>;

@Schema({
  timestamps: true,
  collection: 'module_permissions',
})
export class ModulePermission {
  @ApiProperty({ type: String, required: true, example: 'users-module' })
  @Prop({ type: String, required: true, unique: true })
  key: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt: Date;
}

export const ModulePermissionSchema = SchemaFactory.createForClass(ModulePermission);
ModulePermissionSchema.index({ key: 1 });
