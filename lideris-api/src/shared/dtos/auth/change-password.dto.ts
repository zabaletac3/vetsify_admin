import { ApiProperty } from '@nestjs/swagger';

export default class ChangePasswordDto {
  @ApiProperty({ type: String, required: true, example: 'johndoe@gmail.com' })
  email: string;

  @ApiProperty({ type: String, required: true, example: 'password' })
  password: string;

  @ApiProperty({ type: String, required: true, example: 'password' })
  confirmPassword: string;

  @ApiProperty({ type: String, required: true, example: '1234' })
  otpCode: string;
}
