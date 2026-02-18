import { Body, Controller, Post, Version } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ExtractProductsDto, ProductExtractionService } from './product-extraction.service';

@ApiTags('purchase-requests')
@Controller('purchase-requests')
export class ProductExtractionController {
  constructor(private readonly productExtractionService: ProductExtractionService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Extract products from a file',
    description: 'Extract products from a file',
  })
  @Post('extract-products')
  async extract(@Body() extractProductsDto: ExtractProductsDto) {
    return this.productExtractionService.extract(extractProductsDto);
  }
}
