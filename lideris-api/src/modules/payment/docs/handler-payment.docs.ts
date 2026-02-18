import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BankAccount } from '@shared/enum/supplier.enum';

import { HandlerPaymentDto } from '../dto/handler-payment.dto';
import { PaymentAction } from '../enums/payment-action.enum';

export function ApiHandlerPayments() {
  return applyDecorators(
    ApiOperation({
      summary: 'Execute actions on payments',
      description: `
Executes a specific action on a payment payload. 
The userId is automatically extracted from the authenticated request.

### Supported Actions:
- **${PaymentAction.APPROVE_TOTAL}**: Approve the total amount of one or more payments.
- **${PaymentAction.APPROVE_PARTIAL}**: Approve a partial amount of one or more payments.
- **${PaymentAction.SCHEDULE}**: Schedule a payment date for one or more payments.
- **${PaymentAction.EXECUTE_PAYMENT}**: Register the execution/payment of one or more items.
- **${PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL}**: Register the execution result of a single payment with transaction details.
- **${PaymentAction.MATCH_PAYMENT_WITH_AGENT}**: Trigger the payment matching agent using a supporting document.
- **${PaymentAction.GENERATE_BANK_FILE}**: Generate a bank payment file for one or more payments.
      `,
    }),
    ApiBody({
      type: HandlerPaymentDto,
      examples: {
        [PaymentAction.APPROVE_TOTAL]: {
          summary: 'Approve Total',
          description: 'Approve the full amount for the provided payments.',
          value: {
            action: PaymentAction.APPROVE_TOTAL,
            payload: {
              payments: [
                { paymentId: '65abc1234567890abcdef123', approvedAmount: 500000 },
                { paymentId: '65abc1234567890abcdef456', approvedAmount: 120000 },
              ],
              comments: 'Approving total amounts for invoice #123',
            },
          },
        },
        [PaymentAction.APPROVE_PARTIAL]: {
          summary: 'Approve Partial',
          description: 'Approve a partial amount for the provided payments.',
          value: {
            action: PaymentAction.APPROVE_PARTIAL,
            payload: {
              payments: [{ paymentId: '65abc1234567890abcdef789', approvedAmount: 25000 }],
              comments: 'Partial approval due to budget constraints',
            },
          },
        },
        [PaymentAction.SCHEDULE]: {
          summary: 'Schedule Payment',
          description: 'Schedule a specific payment date for one or more payments.',
          value: {
            action: PaymentAction.SCHEDULE,
            payload: {
              payments: [
                {
                  paymentId: '65abc1234567890abcdef123',
                  scheduledPaymentDate: '2026-03-15T00:00:00.000Z',
                },
              ],
              notes: 'Scheduled for next billing cycle',
            },
          },
        },
        [PaymentAction.MATCH_PAYMENT_WITH_AGENT]: {
          summary: 'Match Payment with Agent',
          description: `Trigger the payment matching agent using a supporting document.

### Payload Fields:
- **documentUrl**: URL of the supporting document (bank statement, receipt, etc.) in PDF, JPG, or PNG format.
- **companyId**: The MongoDB ObjectId of the company to filter candidate payments.
- **lookbackDays** (optional): Number of days to look back for payments (default: 90). Ignored if dateRange is provided.
- **dateRange** (optional): Specific date range {from, to} to search for payments. Ignored if lookbackDays is used.
- **maxCandidates** (optional): Maximum number of candidates to consider (default: 500).

⚠️ **IMPORTANT**: You must provide either **lookbackDays** OR **dateRange**, but NOT both. They are mutually exclusive.
`,
          value: {
            action: PaymentAction.MATCH_PAYMENT_WITH_AGENT,
            payload: {
              documentUrl: 'https://lideris.s3.amazonaws.com/comprobantes/comprobante-bbva.pdf',
              companyId: '67fd2a95f8f66b591dc9b20d',
              lookbackDays: 90,
              dateRange: {
                from: '2026-01-01',
                to: '2026-01-31',
              },
              maxCandidates: 500,
            },
          },
        },
        [PaymentAction.EXECUTE_PAYMENT]: {
          summary: 'Execute Payment',
          description: 'Register the actual execution of payments (e.g., bank transfer finished).',
          value: {
            action: PaymentAction.EXECUTE_PAYMENT,
            payload: {
              payments: [
                {
                  paymentId: '65abc1234567890abcdef123',
                  amount: 500000,
                  paymentDate: '2026-02-10T14:30:00.000Z',
                  reference: 'Ref: INV-001',
                },
              ],
              bankReference: 'TX-987654321',
              paymentMethod: 'TRANSFER',
            },
          },
        },
        [PaymentAction.GENERATE_BANK_FILE]: {
          summary: 'Generate Bank File',
          description: `Generate a bank payment file for one or more payments.

### Payload Fields:
- **bank**: The bank to generate the payment file. Valid values: ${Object.values(BankAccount).join(', ')}.
- **companyId**: The MongoDB ObjectId of the company to filter candidate payments.
- **payments**: The IDs of the payments to generate the payment file.

### Response:
- **url**: The URL of the generated bank payment file.
- **fileName**: The name of the generated bank payment file.
`,
          value: {
            action: PaymentAction.GENERATE_BANK_FILE,
            payload: {
              bank: BankAccount.BANCO_DE_BOGOTA,
              companyId: '67fd2a95f8f66b591dc9b20d',
              payments: ['65abc1234567890abcdef123', '65abc1234567890abcdef456'],
            },
          },
        },
        [PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL]: {
          summary: 'Execute Individual Payment',
          description: `Register the execution result of a single payment with detailed transaction information.

### Payload Fields:
- **paymentId**: The MongoDB ObjectId of the payment to execute.
- **transactionResult**: Result of the transaction (\`'success'\` or \`'failed'\`).
- **paymentExecutionDate**: Date when the payment was executed/attempted.
- **bankReceiptUrl**: URL to the bank receipt or proof of payment attempt.
- **reference** (optional): Transaction reference number.
- **failedReason** (optional): **Required** if transactionResult is \`'failed'\`, **forbidden** otherwise.

### Transaction Flow:
**Success Flow:**
1. Validates payment exists and execution amount is valid
2. Calculates new executed amount and pending balance
3. Updates payment status based on execution state
4. Records execution in payment history
5. Updates associated purchase order if applicable
6. Returns: \`"PAYMENT_EXECUTED: {serial}"\`

**Failed Flow:**
1. Sets payment status to \`bank_error\`
2. Records failure reason in \`bankErrorMessage\`
3. Adds failure event to payment history
4. Returns: \`"PAYMENT_EXECUTION_FAILED: {serial}"\`

### Use Cases:
- **Success**: Record successful payment execution with bank receipt
- **Failed**: Record failed payment attempt with failure reason (e.g., insufficient funds, invalid account)
`,
          value: {
            action: PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL,
            payload: {
              paymentId: '65abc1234567890abcdef123',
              transactionResult: 'success',
              paymentExecutionDate: '2026-02-13T10:30:00.000Z',
              bankReceiptUrl: 'https://lideris.s3.amazonaws.com/receipts/payment-receipt-123.pdf',
              reference: 'TXN-987654321',
            },
          },
        },
      },
    }),
    ApiResponse({
      status: 201,
      description: 'Action executed successfully.',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              message: {
                type: 'string',
                description: 'Success message describing the action result',
              },
            },
          },
          examples: {
            [PaymentAction.APPROVE_TOTAL]: {
              summary: 'Approve Total Response',
              value: {
                message:
                  'PAYMENTS_APPROVED_SUCCESSFULLY: 65abc1234567890abcdef123, 65abc1234567890abcdef456',
              },
            },
            [PaymentAction.APPROVE_PARTIAL]: {
              summary: 'Approve Partial Response',
              value: {
                message: 'PAYMENTS_APPROVED_SUCCESSFULLY: 65abc1234567890abcdef789',
              },
            },
            [PaymentAction.SCHEDULE]: {
              summary: 'Schedule Payment Response',
              value: {
                message: 'PAYMENTS_SCHEDULED_SUCCESSFULLY: 3',
              },
            },
            [PaymentAction.EXECUTE_PAYMENT]: {
              summary: 'Execute Payment Response',
              value: {
                message: 'PAYMENTS_EXECUTED: 5',
              },
            },
            [PaymentAction.EXECUTE_PAYMENT_INDIVIDUAL]: {
              summary: 'Execute Individual Payment Response (Success)',
              value: {
                message: 'PAYMENT_EXECUTED: PAY-2024-001',
              },
            },
            executeIndividualFailed: {
              summary: 'Execute Individual Payment Response (Failed)',
              value: {
                message: 'PAYMENT_EXECUTION_FAILED: PAY-2024-001',
              },
            },
            [PaymentAction.MATCH_PAYMENT_WITH_AGENT]: {
              summary: 'Match Payment with Agent Response',
              value: {
                status: 'success',
                matches: [
                  {
                    paymentId: '65abc1234567890abcdef123',
                    confidence: 0.95,
                    matchedFields: ['amount', 'beneficiary', 'reference'],
                  },
                  {
                    paymentId: '65abc1234567890abcdef456',
                    confidence: 0.87,
                    matchedFields: ['amount', 'date'],
                  },
                ],
              },
            },
          },
        },
      },
    }),
    ApiResponse({
      status: 400,
      description: `Bad Request. The following errors can occur, organized by category:

### 1. Common Validation Errors
| Error Key | Description |
|-----------|-------------|
| \`DUPLICATE_PAYMENT_IDS\` | The request contains duplicate payment IDs. |
| \`PAYMENTS_NOT_FOUND\` | One or more requested payments were not found in the database. |
| \`PAYMENT_ALREADY_APPROVED\` | Payment is already fully approved, has 0 pending balance, or new total exceeds total invoice amount. |

### 2. Approval Logic Errors (specific to Approve Actions)
| Error Key | Description |
|-----------|-------------|
| \`APPROVED_AMOUNT_MUST_BE_POSITIVE\` | The approved amount must be greater than 0. |
| \`APPROVED_AMOUNT_EXCEEDS_PAYMENT_AMOUNT\` | The cumulative approved amount exceeds the total registered payment amount (Total Invoice Amount). |

### 3. Action Consistency Errors
| Error Key | Description |
|-----------|-------------|
| \`INCONSISTENT_ACTION\` | **APPROVE_TOTAL**: Fails if the payment is NOT fully paid after this operation.<br>**APPROVE_PARTIAL**: Fails if the payment IS fully paid after this operation. |

### 4. Schedule Errors
| Error Key | Description |
|-----------|-------------|
| \`SCHEDULED_DATE_CANNOT_BE_IN_PAST\` | The scheduled payment date cannot be in the past. |

### 5. System Errors
| Error Key | Description |
|-----------|-------------|
| \`ERROR_UPDATING_PAYMENTS\` | Bulk update operation failed to update all expected records. |

### 6. Execution Errors (specific to Execute Payment Action)
| Error Key | Description |
|-----------|-------------|
| \`PAYMENT_AMOUNT_EXCEEDED_APPROVED\` | The execution amount exceeds the approved amount for the payment. |
| \`PAYMENT_AMOUNT_LESS_THAN_APPROVED\` | The execution amount is less than the approved amount for the payment. |

### 7. Generate Bank File Errors
| Error Key | Description |
|-----------|-------------|
| \`BANK_NOT_SUPPORTED\` | The bank to pay is not supported. |
| \`COMPANY_NOT_FOUND\` | The company was not found. |
| \`PAYMENTS_NOT_FOUND\` | One or more requested payments were not found in the database. |
| \`PAYMENT_NOT_BELONG_TO_COMPANY\` | The payment does not belong to the company. |
| \`PAYMENT_METHOD_NOT_SUPPORTED\` | The payment method is not supported. |
| \`PAYMENT_APPROVED_AMOUNT_ZERO_OR_NEGATIVE\` | The payment approved amount must be greater than 0. |

### 8. Individual Execution Errors (specific to Execute Individual Payment Action)
| Error Key | Description |
|-----------|-------------|
| \`PAYMENT_NOT_FOUND\` | The specified payment ID does not exist in the database. |
| \`EXECUTION_EXCEEDS_APPROVED\` | Cannot execute more than the available approved amount. Shows available amount in error message. |
| \`INVALID_EXECUTION_AMOUNT\` | The execution amount must be greater than zero. |

**Note**: When \`transactionResult\` is \`'failed'\`, the payment status is set to \`bank_error\` and the failure is recorded in history. No validation errors are thrown for failed transactions.
`,
    }),
    ApiResponse({
      status: 401,
      description: 'Unauthorized.',
    }),
  );
}
