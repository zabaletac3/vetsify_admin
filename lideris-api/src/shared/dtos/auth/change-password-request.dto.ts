import { ApiProperty } from '@nestjs/swagger';

export default class ChangePasswordRequestDto {
  @ApiProperty({ type: String, required: true, example: 'johndoe@gmail.com' })
  email: string;

  @ApiProperty({ type: String, required: true, example: 'password' })
  actualPassword: string;

  @ApiProperty({ type: String, required: true, example: 'password' })
  newPassword: string;

  @ApiProperty({ type: String, required: true, example: 'password' })
  confirmNewPassword: string;
}
