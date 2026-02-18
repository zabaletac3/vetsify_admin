import { ApiProperty } from '@nestjs/swagger';
import { LevelOfPriority } from '@shared/enum/generic.enum';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

export class AddOrRemoveDocumentUrlPrePurchaseOrderDto {
  @ApiProperty({ type: String, required: true, enum: AddOrRemoveQuery })
  action: AddOrRemoveQuery;

  @ApiProperty({ type: String, required: true, example: '677e8561bb14a8a6b3dc2cd1' })
  documentUrl: string;
}

export class UpdatePrePurchaseOrderDto {
  @ApiProperty({ type: [String], required: false, example: ['677e8561bb14a8a6b3dc2cd1'] })
  removeQuotationIds?: string[];

  @ApiProperty({
    type: [AddOrRemoveDocumentUrlPrePurchaseOrderDto],
    required: false,
    example: { action: AddOrRemoveQuery.ADD, documentUrl: '677e8561bb14a8a6b3dc2cd1' },
  })
  addOrremoveDocumentUrls?: AddOrRemoveDocumentUrlPrePurchaseOrderDto;

  @ApiProperty({ type: String, required: false, enum: LevelOfPriority })
  priority?: LevelOfPriority;
}
