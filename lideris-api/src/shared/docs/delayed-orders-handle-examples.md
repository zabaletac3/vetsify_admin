# Delayed Orders Handle API Examples

## Overview

The `/api/v1/purchase-order/delayed-orders/handle` endpoint provides a unified interface for managing delayed orders operations using an action-based pattern, similar to the delivery handle pattern. This endpoint replaces the previous polymorphic approach for better clarity and consistency.

## Available Actions

- `check`: Verify and update delayed orders status
- `schedule`: Schedule a single delayed orders verification
- `schedule-multiple`: Schedule multiple delayed orders verifications
- `schedule-recurring`: Schedule recurring delayed orders verifications
- `trigger-daily`: Manually trigger daily delayed orders verification
- `trigger-frequent`: Manually trigger frequent delayed orders verification

## Request Examples

### 1. Check Delayed Orders

```json
{
  "action": "check",
  "companyId": "507f1f77bcf86cd799439011"
}
```

### 2. Schedule Single Verification

```json
{
  "action": "schedule",
  "companyId": "507f1f77bcf86cd799439011",
  "delayMinutes": 30
}
```

### 3. Schedule Multiple Verifications

```json
{
  "action": "schedule-multiple",
  "companyIds": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012"
  ],
  "delayMinutes": 15
}
```

### 4. Schedule Recurring Verification

```json
{
  "action": "schedule-recurring",
  "companyId": "507f1f77bcf86cd799439011",
  "intervalMinutes": 120,
  "maxExecutions": 10
}
```

### 5. Trigger Daily Check

```json
{
  "action": "trigger-daily"
}
```

### 6. Trigger Frequent Check

```json
{
  "action": "trigger-frequent"
}
```

## Response Format

All responses follow this structure:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "operationType": "check",
  "data": {
    // Specific data according to operation type
  }
}
```

## Error Handling

The endpoint validates required parameters based on the action:

- `schedule` and `schedule-recurring` require `companyId`
- `schedule-multiple` requires `companyIds` array
- `check`, `trigger-daily`, and `trigger-frequent` have no required parameters

## Benefits of Action-Based Pattern

1. **Clarity**: Each action is explicitly defined with its required parameters
2. **Consistency**: Follows the same pattern as delivery operations
3. **Validation**: Built-in parameter validation per action type
4. **Maintainability**: Easy to add new actions or modify existing ones
5. **Documentation**: Clear API documentation with Swagger integration
