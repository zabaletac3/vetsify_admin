import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class UpdateAuditLogDto {
  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  supplierId: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  auditLogId: Types.ObjectId;

  @ApiProperty({
    type: String,
    example: 'note',
  })
  note?: string;
}
