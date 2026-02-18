import { PartialType, OmitType, ApiProperty } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { BussinessAdvisor } from '@shared/schemas/purchase-order.schema';

import { CreatePurchaseOrderDto } from './create-purchase-order.dto';

export class AddOrRemoveDocumentUrlPurchaseOrderDto {
  @ApiProperty({ type: String, required: true, enum: AddOrRemoveQuery })
  action: AddOrRemoveQuery;

  @ApiProperty({ type: String, required: true, example: 'https://example.com/document.pdf' })
  documentUrl: string;
}

export class UpdatePurchaseOrderDto extends PartialType(
  OmitType(CreatePurchaseOrderDto, ['companyId', 'purchaseRequestId']),
) {
  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  notesToAdd?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  notesToRemove?: string[];

  @ApiProperty({
    type: AddOrRemoveDocumentUrlPurchaseOrderDto,
    required: false,
    example: { action: AddOrRemoveQuery.ADD, documentUrl: '681cb8860d1e600be8dd0a4c' },
  })
  addOrRemoveDocumentUrls?: AddOrRemoveDocumentUrlPurchaseOrderDto;

  @ApiProperty({
    type: [AddOrRemoveDocumentUrlPurchaseOrderDto],
    required: false,
    example: [{ action: AddOrRemoveQuery.ADD, documentUrl: '681cb8860d1e600be8dd0a4c' }],
  })
  addOrRemovePaymentSupportDocuments?: AddOrRemoveDocumentUrlPurchaseOrderDto[];

  @ApiProperty({
    type: BussinessAdvisor,
    required: false,
    example: {
      name: 'John Doe',
      position: 'Business Advisor',
      email: 'john.doe@example.com',
      phone: '+57 317 890 1234',
      emailAddress: 'john.doe@example.com',
    },
  })
  businessAdvisor?: BussinessAdvisor;
}
