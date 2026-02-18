import { ApiProperty } from '@nestjs/swagger';
import { Area, Gender } from '@shared/enum/generic.enum';

export class FilterUsersDto {
  @ApiProperty({ type: String, required: false, example: '507f1f77bcf86cd799439011' })
  companyId?: string;

  @ApiProperty({ type: String, required: false, example: 'John' })
  text?: string;

  @ApiProperty({ type: String, required: false, example: Gender.MALE })
  gender?: Gender;

  @ApiProperty({ type: String, required: false, example: Area.ADMINISTRATIVE })
  area?: Area;

  @ApiProperty({ type: String, required: false, example: '507f1f77bcf86cd799439011' })
  departmentId?: string;

  @ApiProperty({ type: Boolean, required: false, default: true })
  isActive?: boolean;
}
