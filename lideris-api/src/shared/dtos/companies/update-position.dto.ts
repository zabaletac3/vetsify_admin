import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { FrequencyType } from '@shared/enum/position.enum';

import CreatePositionDto from './create-position.dto';

// DTO para las operaciones de funciones
export enum FunctionActionType {
  ADD = 'add',
  REMOVE = 'remove',
  UPDATE = 'update',
}

export class FunctionDto {
  @ApiProperty({ required: true })
  description: string;

  @ApiProperty({ enum: FrequencyType, required: true })
  frequency: FrequencyType;
}

export class AddOrRemoveFunctionDto {
  @ApiProperty({ enum: FunctionActionType, required: true })
  action: FunctionActionType;

  @ApiProperty({ type: FunctionDto, required: false })
  function?: FunctionDto;

  @ApiProperty({
    required: false,
    example: '67fd2a95f8f66b591dc9b20d',
    description: 'ID of the function to update or remove (required for update and remove actions)',
  })
  functionId: string;
}

export default class UpdatePositionDto extends PartialType(
  OmitType(CreatePositionDto, ['departmentId', 'areaId']),
) {
  @ApiProperty({ type: [String], required: false, example: ['682b76e69a961be3f38ab49d'] })
  addApps: string[];

  @ApiProperty({ type: [String], required: false, example: ['682b76e69a961be3f38ab49d'] })
  removeApps: string[];

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
    description:
      'ID del departamento al que se asignará la posición. No se puede cambiar departamento y área al mismo tiempo.',
  })
  departmentId?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId(),
    description:
      'ID del área al que se asignará la posición. El área debe pertenecer al departamento actual de la posición. No se puede cambiar departamento y área al mismo tiempo.',
  })
  areaId?: string;

  @ApiProperty({ type: AddOrRemoveFunctionDto, required: false })
  handleFunction?: AddOrRemoveFunctionDto;
}
