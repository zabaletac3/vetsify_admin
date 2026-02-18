import { OmitType, PartialType } from '@nestjs/swagger';
import { Product } from '@shared/schemas/product.schema';

/**
 * Query product dto
 * @extends PartialType of Product
 * @omit omit specific fields
 */
export class QueryProductDto extends PartialType(
  OmitType(Product, ['categoryId', 'deletedAt', 'images', 'minStockLevel', 'dimensions']),
) {}
