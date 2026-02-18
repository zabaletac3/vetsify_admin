import { ApiProperty } from '@nestjs/swagger';
import { Area, Gender, MaritalStatus } from '@shared/enum/generic.enum';
import { Types } from 'mongoose';
import { DocumentType } from '@shared/enum/generic.enum';

export class CreateUserDto {
  @ApiProperty({ type: String, required: true, example: 'John' })
  fullName: string;

  @ApiProperty({ type: String, required: false, example: '+3499134912' })
  phone?: string;

  @ApiProperty({ type: String, required: true, example: 'johnDoe@test.com' })
  email: string;

  @ApiProperty({ type: String, required: false, example: 'johnDoe' })
  userName: string;

  @ApiProperty({ type: String, required: false, example: Gender.MALE })
  gender?: Gender;

  @ApiProperty({ type: String, required: true, example: '123456asdasda' })
  password: string;

  @ApiProperty({ type: String, required: false, example: Area.ADMINISTRATIVE })
  area?: Area;

  @ApiProperty({ type: [String], required: false, example: '1234567890' })
  companies?: string[];

  @ApiProperty({ type: Boolean, required: false, default: true })
  isActive?: boolean;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  })
  profileImages?: string[];

  @ApiProperty({ type: [String], required: false, example: ['permission1', 'permission2'] })
  permissions?: Types.ObjectId[];

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  role?: Types.ObjectId;

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId(), new Types.ObjectId()],
  })
  position?: Types.ObjectId[];

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  salaryConfig?: Types.ObjectId;
}
