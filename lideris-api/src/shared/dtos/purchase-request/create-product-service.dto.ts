import { ApiProperty } from '@nestjs/swagger';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { Types } from 'mongoose';

export class CreateProductOrServiceDto {
  @ApiProperty({
    type: String,
    enum: PurchaseItemType,
    required: true,
    example: PurchaseItemType.product,
    description: 'Lo que se esta agregando es un producto o servicio',
  })
  type: PurchaseItemType;

  @ApiProperty({
    required: true,
    type: String,
    example: new Types.ObjectId().toString(),
    description: 'The id of the company',
  })
  companyId: string;

  @ApiProperty({
    required: true,
    example: 'Product or Service 1',
    description: 'The name of the product or service',
  })
  name: string;

  @ApiProperty({
    required: true,
    example: 'Product or Service 1 description',
    description: 'The description of the product or service',
  })
  description: string;

  @ApiProperty({
    description: 'The weight of the product',
    required: false,
    type: Number,
    example: 1000,
  })
  weight?: number;

  @ApiProperty({
    description: 'The dimensions of the product',
    required: false,
    type: String,
    example: '10x10x10',
  })
  dimensions?: string;

  @ApiProperty({
    description: 'The unit of measure of the product',
    required: false,
    type: String,
    example: 'kg',
  })
  unitMeasure?: string;

  @ApiProperty({
    description: 'The measurement magnitude of the product',
    required: false,
    type: String,
    example: 'LGL',
  })
  measurementMagnitude?: string;

  @ApiProperty({
    description: 'The images of the product',
    required: false,
    type: [String],
    example: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  })
  images: string[];

  @ApiProperty({
    description: 'The urls of the product',
    required: false,
    type: [String],
    example: ['https://example.com/url1', 'https://example.com/url2'],
  })
  urls: string[];

  @ApiProperty({
    description: 'The category supplier id of the product',
    required: false,
    type: [String],
    example: ['67fd2a95f8f66b591dc9b20d', '67fd2a95f8f66b591dc9b20e'],
  })
  categorySupplierIds?: string[];
}
