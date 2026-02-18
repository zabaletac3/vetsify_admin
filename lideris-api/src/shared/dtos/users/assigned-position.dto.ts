import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export default class AssignedPositionDto {
  @ApiProperty({
    description: 'The user id',
    example: new Types.ObjectId(),
  })
  userId: string;

  @ApiProperty({
    description: 'The position id',
    example: new Types.ObjectId(),
  })
  positionId: string;
}
