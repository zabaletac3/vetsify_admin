import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class DeleteAuditLogDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  auditLogId: string;
}
