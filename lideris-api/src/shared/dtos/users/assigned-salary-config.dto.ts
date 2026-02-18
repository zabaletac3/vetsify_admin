import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export default class AssignedSalaryConfigDto {
  @ApiProperty({
    description: 'The user id',
    example: new Types.ObjectId(),
  })
  userId: string;

  @ApiProperty({
    description: 'The salary config id',
    example: new Types.ObjectId(),
  })
  salaryConfigId: string;
}
