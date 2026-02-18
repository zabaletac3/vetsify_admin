import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class ListUsersWithExceptionsDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  companyId: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  userId: string;
}
