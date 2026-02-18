import { ApiProperty } from '@nestjs/swagger';
export class GoogleUserDto {
  @ApiProperty({ type: String, required: true, example: 'google token Id' })
  idToken: string;
}
