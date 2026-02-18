import { ApiProperty } from '@nestjs/swagger';
import { FrequencyType, PositionType } from '@shared/enum/position.enum';
import { PositionFunction } from '@shared/schemas/position.schema';

export default class CreatePositionDto {
  @ApiProperty({ type: String, required: true, example: 'Cirujano Cardiovascular' })
  name: string;
  @ApiProperty({
    type: String,
    required: true,
    example:
      'Dirigir, coordinar y supervisar todas las actividades médicas y asistenciales de la clínica, garantizando la calidad del servicio y el cumplimiento de los protocolos médicos establecidos.',
  })
  description: string;
  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  departmentId: string;
  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  areaId: string;
  @ApiProperty({ type: String, required: false, example: '682b76e69a961be3f38ab49d' })
  reportsTo?: string;
  @ApiProperty({ type: [String], required: false, example: ['682b76e69a961be3f38ab49d'] })
  supervisedPositions?: string[];
  @ApiProperty({ type: String, required: true, example: '682b76e69a961be3f38ab49d' })
  hierarchicalLevelId: string;
  @ApiProperty({
    type: [PositionFunction],
    required: true,
    example: [
      {
        description:
          'Supervisar y coordinar las actividades de los jefes de área médica y asistencial.',
        frequency: FrequencyType.DAILY,
      },
    ],
  })
  functions: PositionFunction[];
  @ApiProperty({
    type: String,
    required: false,
    enum: PositionType,
    example: PositionType.COLLABORATOR,
  })
  positionType: PositionType;
  @ApiProperty({ type: String, required: false, example: '682b76e69a961be3f38ab49d' })
  parentCompany?: string;
}
