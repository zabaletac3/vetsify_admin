import { ApiProperty } from '@nestjs/swagger';
import { DocumentAffected } from '@shared/schemas/history-user-log-audit.schema';
import { ChangeBy } from '@shared/schemas/history-user-log-audit.schema';

export class CreateHistoryLogDto {
  @ApiProperty({ type: ChangeBy, required: true })
  changeBy: ChangeBy;

  @ApiProperty({ required: true })
  operationType: string;

  @ApiProperty({ type: DocumentAffected, required: true })
  documentAffected: DocumentAffected;

  @ApiProperty({ required: true })
  affectedTime: Date;
}
