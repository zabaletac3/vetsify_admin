import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiExtraModels } from '@nestjs/swagger';

import { PaymentsMetricsDto } from '../dto/payments-filter.dto';

/**
 * Swagger documentation decorator for GET /payments/company/:companyId endpoint
 */
export function ApiGetAllPayments() {
  return applyDecorators(
    ApiExtraModels(PaymentsMetricsDto),
    ApiOperation({
      summary: 'Get all payments by company',
      description: `Returns a paginated list of payments for a specific company with filtering capabilities.

**Response includes metrics**:
- \`toManage\`: Payments with status 'pending'
- \`overdue\`: Payments with due date in the past
- \`managed\`: Payments with status 'completed', 'payment_executed', or 'paid'
- \`inManagement\`: Payments in intermediate states (accounting review, audit, bank verification, etc.)

**Available filters**:
- \`search\`: Search by beneficiary name or payment serial
- \`paymentType\`: Filter by payment type (credit, cash, etc.)
- \`totalValueInitial/totalValueFinal\`: Filter by total invoice amount range
- \`pendingBalanceInitial/pendingBalanceFinal\`: Filter by pending balance range
- \`programedInitialDate/programedEndDate\`: Filter by scheduled payment date range
- \`isProgramed\`: Filter by whether payment is scheduled (true/false)
- \`limitInitialDate/limitEndDate\`: Filter by due date range
- \`status\`: Filter by status (comma-separated values, e.g. 'pending,approved_total')`,
    }),
    ApiResponse({
      status: 200,
      description: 'Paginated list of payments with metrics',
      schema: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/PaymentRecords' },
          },
          total: { type: 'number', example: 25 },
          totalPages: { type: 'number', example: 3 },
          metrics: { $ref: '#/components/schemas/PaymentsMetricsDto' },
        },
      },
    }),
    ApiResponse({
      status: 404,
      description: `Not Found. Error keys:

| Error Key | Description |
|-----------|-------------|
| \`COMPANY_NOT_FOUND\` | The specified company does not exist |
`,
    }),
  );
}
