import { ApiProperty } from '@nestjs/swagger';

export default class LoginTwoFactorDto {
  @ApiProperty({ type: String, required: true, example: '6453' })
  otpCode: string;

  @ApiProperty({
    type: String,
    required: true,
    example:
      'ZCI6IjY3MmE0ZmNlYzRhNWJhODcxY2M1MDUwNiIsInJvbGUiOiJzdXBlckFkbWluIiwiaWF0IjoxNzMyODIxMjMzLCJ',
  })
  token: string;
}
