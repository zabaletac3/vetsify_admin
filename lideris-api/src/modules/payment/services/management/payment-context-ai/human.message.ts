// src/modules/payments/ai-agents/payment-context/human.message.ts

export const humanMessage = `Analyze the following payment candidate for matching context:

PAYMENT INFORMATION:
- Payment ID: {{PAYMENT_ID}}
- Serial: {{SERIAL}}
- Status: {{STATUS}}

BENEFICIARY:
- Name: {{BENEFICIARY_NAME}}
- ID Number: {{IDENTIFICATION_NUMBER}}
- Bank: {{BANK_NAME}}
- Account: {{ACCOUNT_NUMBER}}
- Account Type: {{ACCOUNT_TYPE}}

AMOUNTS:
- Net Payment Amount: {{NET_AMOUNT}} COP
- Approved Amount: {{APPROVED_AMOUNT}} COP
- Pending Balance: {{PENDING_BALANCE}} COP

PAYMENT DETAILS:
- Payment Method: {{PAYMENT_METHOD}}
- Currency: {{CURRENCY}}
- Due Date: {{DUE_DATE}}
- Execution Date: {{EXECUTION_DATE}}

LINKED INVOICES ({{INVOICE_COUNT}}):
{{INVOICES_JSON}}

Provide your analysis in JSON format as specified in the system prompt.`;
