import { ApiProperty, OmitType } from '@nestjs/swagger';

import { CreateUserDto } from './create-user.dto';

export class AdminRegisterUserDto extends OmitType(CreateUserDto, ['password'] as const) {
  @ApiProperty({ type: String, required: false, example: '123456asdasda' })
  password?: string;
}
