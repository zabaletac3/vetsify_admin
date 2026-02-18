import { ApiProperty } from '@nestjs/swagger';
import { Area, Gender } from '@shared/enum/generic.enum';

export default class RegisterUserDto {
  @ApiProperty({ type: String, required: false, example: 'johnDoe@test.com' })
  email: string;

  @ApiProperty({ type: String, required: false, example: 'john2024*' })
  password?: string;

  @ApiProperty({ type: String, required: false, example: 'John Doe' })
  fullName?: string;

  @ApiProperty({ type: String, required: false, example: '1234567890' })
  companyId?: string;

  @ApiProperty({ type: String, required: false, example: 'johnDoe' })
  userName?: string;

  @ApiProperty({ type: String, required: true, example: Gender.MALE })
  gender: Gender;

  @ApiProperty({ type: String, required: false, example: Area.ADMINISTRATIVE })
  area?: Area;

  @ApiProperty({ type: [String], required: false, example: ['https://example.com/image1.jpg'] })
  profileImages?: string[];
}
