import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class CreateAuditLogDto {
  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  _id?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  userId: Types.ObjectId;

  @ApiProperty({
    type: Date,
    example: new Date().toISOString(),
  })
  date: Date;

  @ApiProperty({
    type: String,
    example: 'note',
  })
  note: string;
}
