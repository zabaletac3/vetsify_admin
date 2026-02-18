import { ApiProperty } from '@nestjs/swagger';
import { SchemaTypes, Types } from 'mongoose';

export class CreateNoteDto {
  @ApiProperty({ type: SchemaTypes.ObjectId, required: false, example: new Types.ObjectId() })
  createdBy?: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'Note of the purchase order' })
  note: string;
}
