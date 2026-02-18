import { ApiProperty } from '@nestjs/swagger';

export class AuditLogDto {
  @ApiProperty()
  date: Date;

  @ApiProperty()
  note: string;
}
