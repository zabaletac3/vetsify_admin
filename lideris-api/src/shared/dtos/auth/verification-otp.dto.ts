import { ApiProperty } from '@nestjs/swagger';

export default class VerificationOtpDto {
  @ApiProperty({ type: String, required: true, example: '6453' })
  otpCode: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'userrecovery@user.com',
  })
  email: string;
}
