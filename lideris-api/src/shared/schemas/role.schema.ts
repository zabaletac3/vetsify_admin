import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, Types } from 'mongoose';

export type RoleDocument = HydratedDocument<Role>;

@Schema({
  timestamps: true,
  collection: 'roles',
})
export class Role {
  @ApiProperty({ type: String, required: true, example: 'Admin' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Administrator role with full access' })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({
    type: [String],
    required: true,
    example: [new Types.ObjectId(), new Types.ObjectId()],
  })
  @Prop({ type: [String], required: true })
  permissions: string[];

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({ type: Boolean, required: false, example: false })
  @Prop({ type: Boolean, required: false, default: false })
  isDefault: boolean;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['users-module', 'roles-module'],
  })
  @Prop({ type: [String], required: false })
  modulesAllowed: string[];

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
RoleSchema.index({ name: 1 });
