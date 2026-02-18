import { ApiProperty } from '@nestjs/swagger';

export class ChangeEmailDto {
  @ApiProperty({ type: String, required: true, example: '68080cd43272f8f1e58dee74' })
  userId: string;

  @ApiProperty({ type: String, required: true, example: 'newemail@example.com' })
  newEmail: string;
}

export class ChangeEmailRequestDto {
  @ApiProperty({ type: String, required: true, example: '68080cd43272f8f1e58dee74' })
  userId: string;

  @ApiProperty({ type: String, required: true, example: 'newemail@example.com' })
  email: string;
}
