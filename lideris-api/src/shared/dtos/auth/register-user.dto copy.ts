import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export default class RegisterUserDto {
  @ApiProperty({ type: String, required: false, example: 'johnDoe@test.com' })
  email: string;

  @ApiProperty({ type: String, required: false, example: 'john2024*' })
  password?: string;

  @ApiProperty({ type: String, required: false, example: 'John Doe Smit' })
  fullName: string;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  role: Types.ObjectId;
}
