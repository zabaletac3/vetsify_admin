import { Module } from '@nestjs/common';

import { QuotationGatewayService } from './quotation-gateway.service';
import { QuotationGateway } from './quotation-gateway.gateway';

@Module({
  providers: [QuotationGateway, QuotationGatewayService],
})
export class QuotationGatewayModule {}
