import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { FrequencyType, ParentScope, PositionType } from '@shared/enum/position.enum';

import { Department } from './deparment.schema';
import { Company } from './company.schema';
import { Permission } from './permission.schema';
import { Apps } from './apps.schema';
import { Area } from './area.schema';
import { Parents } from './parents.schema';

export type PositionDocument = HydratedDocument<Position>;

@Schema({
  _id: true,
})
export class PositionFunction {
  @ApiProperty({ type: String, example: '67fd2a95f8f66b591dc9b20d' })
  _id?: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    example: 'Supervisar y coordinar las actividades de los jefes de área médica y asistencial.',
  })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({
    type: String,
    enum: FrequencyType,
    required: true,
    example: FrequencyType.DAILY,
  })
  @Prop({ type: String, enum: FrequencyType, required: true })
  frequency: FrequencyType;
}

@Schema({
  _id: true,
})
export class ParentScopes {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: true, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Parents.name })
  parentId: Types.ObjectId;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: true, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, enum: ParentScope, required: true, example: ParentScope.ALL })
  @Prop({ type: String, enum: ParentScope })
  scope: ParentScope;
}

@Schema({
  timestamps: true,
  collection: 'positions',
})
export class Position {
  @ApiProperty({ type: String, required: true, example: 'Cirujano Cardiovascular' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    type: String,
    required: false,
    example:
      'Dirigir, coordinar y supervisar todas las actividades médicas y asistenciales de la clínica, garantizando la calidad del servicio y el cumplimiento de los protocolos médicos establecidos.',
  })
  @Prop({ type: String })
  description: string;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name })
  companyId: Types.ObjectId;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name })
  departmentId: Types.ObjectId;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Area.name })
  areaId: Types.ObjectId;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: Position.name, required: false })
  reportsTo?: Types.ObjectId;

  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: '682b76e69a961be3f38ab49d' })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'HierarchicalLevel', required: false })
  hierarchicalLevelId?: Types.ObjectId;

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: [
      {
        positionId: '682b76e69a961be3f38ab49d',
      },
    ],
    description: 'Cargos que este cargo supervisa',
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Position.name, default: [] })
  supervisedPositions?: Types.ObjectId[];

  @ApiProperty({
    type: [PositionFunction],
    required: false,
    example: [
      {
        description:
          'Supervisar y coordinar las actividades de los jefes de área médica y asistencial.',
        frequency: FrequencyType.DAILY,
      },
    ],
  })
  @Prop({ type: [PositionFunction], default: [], required: false })
  functions?: PositionFunction[];

  // TODO: Agregar nivle gerarquico

  @ApiProperty({
    type: PositionType,
    required: false,
    enum: PositionType,
    example: PositionType.COLLABORATOR,
  })
  @Prop({ type: String, required: false })
  positionType: string;

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: ['682b76e69a961be3f38ab49d'],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Permission.name, default: [] })
  permissions?: Types.ObjectId[];

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: ['682b76e69a961be3f38ab49d'],
  })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Apps.name, default: [], required: false })
  apps?: Types.ObjectId[];

  @ApiProperty({
    type: [ParentScopes],
    required: false,
    example: [
      {
        parentId: '682b76e69a961be3f38ab49d',
        companyId: '682b76e69a961be3f38ab49d',
        scope: ParentScope.ALL,
      },
    ],
  })
  @Prop({ type: [ParentScopes], default: [], required: false })
  parentScopes?: ParentScopes[];

  @ApiProperty({ type: String, required: false, example: 'PST-1234567890' })
  @Prop({ type: String, required: false })
  serial: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt?: Date;

  @ApiProperty({ type: Boolean, required: false, example: true })
  @Prop({ type: Boolean, required: false, default: true })
  isActive?: boolean;
}

export const PositionSchema = SchemaFactory.createForClass(Position);

PositionSchema.pre('save', function (next) {
  if (!this.serial) {
    this.serial = `PST-${this._id.toString().slice(-4).toUpperCase()}`;
  }
  next();
});

PositionSchema.virtual('department', {
  ref: Department.name,
  localField: 'departmentId',
  foreignField: '_id',
  justOne: true,
});

PositionSchema.set('toObject', { virtuals: true });
PositionSchema.set('toJSON', { virtuals: true });
