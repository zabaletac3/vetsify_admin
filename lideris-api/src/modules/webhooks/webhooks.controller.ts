import { Body, Controller, Post, Version } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  WebhookReceivedExpensesSheetAndSurgicalDescriptionDto,
  WebhookReceivedExpensesSheetAndSurgicalDescriptionResponseDto,
} from '@shared/dtos/webhooks/webhook-received-expenses-sheet-and-surgical-description.dto';

import { WebhooksService } from './webhooks.service';

@Controller('webhooks')
@ApiTags('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('expense-sheet-surgical-description')
  @Version('1')
  @ApiOperation({ summary: 'Receive expense sheet and surgical description webhook' })
  @ApiResponse({
    status: 200,
    description: 'Webhook received successfully',
    type: WebhookReceivedExpensesSheetAndSurgicalDescriptionResponseDto,
  })
  async receiveExpenseSheetAndSurgicalDescription(
    @Body() data: WebhookReceivedExpensesSheetAndSurgicalDescriptionDto,
  ) {
    return await this.webhooksService.webhookReceivedExpenseSheetAndSurgicalDescription(data);
  }
}
