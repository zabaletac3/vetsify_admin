import { ApiProperty } from '@nestjs/swagger';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';

export class SearchProductServiceResponseDto {
  @ApiProperty({
    type: String,
    enum: PurchaseItemType,
    required: true,
    example: PurchaseItemType.product,
  })
  type: PurchaseItemType;

  @ApiProperty({ type: String, required: true, example: 'id of the product/service' })
  id: string;

  @ApiProperty({ type: String, required: true, example: 'name of the product/service' })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'description of the product/service' })
  description: string;

  @ApiProperty({ type: [String], required: false, example: 'image of the product/service' })
  image?: string[];

  @ApiProperty({
    type: String,
    required: true,
    example: 'last purchase date of the product/service',
  })
  lastPurchaseDate: Date | null;

  @ApiProperty({ type: Number, required: false, example: 1000 })
  weight?: number;

  @ApiProperty({ type: String, required: false, example: '10x10x10' })
  dimensions?: string;

  @ApiProperty({ type: String, required: false, example: 'kg' })
  unitMeasure?: string;

  @ApiProperty({ type: Number, required: false, example: 100000 })
  price?: number;

  @ApiProperty({ type: Boolean, required: false, example: false, default: false })
  inRevision?: boolean;

  @ApiProperty({ type: [String], required: false, example: ['67ffce197299624d3983fe62'] })
  categorySupplierIds?: string[];
}
