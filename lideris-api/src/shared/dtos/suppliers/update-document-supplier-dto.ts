import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class UpdateSupplierDocumentDto {
  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  supplierId: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  documentId: Types.ObjectId;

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
}
