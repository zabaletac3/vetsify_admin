import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiExtraModels, ApiQuery } from '@nestjs/swagger';

import { PaymentRecords } from '../schemas/payment.schema';

/**
 * Swagger documentation decorator for GET /payments/:id endpoint
 */
export function ApiGetPaymentById() {
  return applyDecorators(
    ApiExtraModels(PaymentRecords),
    ApiOperation({
      summary: 'Get payment by ID',
      description: `Returns a payment by its ID with paginated history.

**Response includes**:
- \`payment\`: The payment document with paginated history
- \`totalHistory\`: Total number of history items (after search filter if applied)
- \`totalHistoryPages\`: Total number of pages for history pagination

**History search**: The \`historySearch\` parameter filters history by eventType, description, previousStatus, newStatus, serial, or user fullName.`,
    }),
    ApiResponse({
      status: 200,
      description: 'Payment with paginated history',
      schema: {
        type: 'object',
        properties: {
          payment: { $ref: '#/components/schemas/PaymentRecords' },
          totalHistory: { type: 'number', example: 15, description: 'Total history items' },
          totalHistoryPages: { type: 'number', example: 2, description: 'Total pages for history' },
        },
      },
    }),
    ApiResponse({
      status: 404,
      description: `Not Found. Error keys:

| Error Key | Description |
|-----------|-------------|
| \`PAYMENT_NOT_FOUND\` | The specified payment does not exist |
`,
    }),
    ApiQuery({
      name: 'historySkip',
      required: false,
      type: Number,
      description: 'Number of history items to skip (default: 0)',
      example: 0,
    }),
    ApiQuery({
      name: 'historyLimit',
      required: false,
      type: Number,
      description: 'Number of history items to return (default: 10)',
      example: 10,
    }),
    ApiQuery({
      name: 'historySearch',
      required: false,
      type: String,
      description:
        'Search term to filter history by eventType, description, previousStatus, newStatus, serial, or user fullName',
      example: 'approved',
    }),
  );
}
