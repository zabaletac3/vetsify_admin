import { ApiProperty } from '@nestjs/swagger';
import { Types } from 'mongoose';

export class DeleteSupplierDocumentDto {
  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  supplierId: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: true, example: new Types.ObjectId() })
  documentId: Types.ObjectId;
}
