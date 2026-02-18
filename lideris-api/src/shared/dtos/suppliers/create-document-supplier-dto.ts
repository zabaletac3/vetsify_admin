import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class CreateSupplierDocumentDto {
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
    example: 'www.documents.com/example.pdf',
  })
  document: string;

  @ApiProperty({
    type: String,
    example: 'example',
  })
  name: string;

  @ApiProperty({
    type: String,
    example: 'Document example for supplier',
  })
  description: string;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  startDate: Date;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  endDate: Date;
}
