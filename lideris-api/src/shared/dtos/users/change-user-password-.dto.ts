import { ApiProperty } from '@nestjs/swagger';

export class ChangeUserPasswordDto {
  @ApiProperty({
    description: 'Old password',
    example: 'oldPassword',
  })
  oldPassword: string;

  @ApiProperty({
    description: 'New password',
    example: 'newPassword',
  })
  newPassword: string;

  @ApiProperty({
    description: 'Confirm new password',
    example: 'newPassword',
  })
  confirmNewPassword: string;
}
