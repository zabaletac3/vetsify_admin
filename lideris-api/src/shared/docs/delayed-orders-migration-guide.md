# Delayed Orders API Migration Guide

## Overview

The delayed orders API has been refactored to use an action-based pattern similar to the delivery handle pattern. This provides better clarity, consistency, and maintainability.

## Changes Made

### ✅ New Endpoint
- **New**: `/api/v1/purchase-order/delayed-orders/handle` - Action-based pattern
- **Removed**: `/api/v1/purchase-order/delayed-orders/execute` - Polymorphic pattern

### ✅ Improved Documentation
- Detailed API documentation with specific error cases per action
- Clear parameter requirements for each action type
- Comprehensive response examples

## Migration Examples

### Before (Polymorphic Pattern)
```json
POST /api/v1/purchase-order/delayed-orders/execute
{
  "type": "check",
  "companyId": "507f1f77bcf86cd799439011"
}
```

### After (Action-Based Pattern)
```json
POST /api/v1/purchase-order/delayed-orders/handle
{
  "action": "check",
  "companyId": "507f1f77bcf86cd799439011"
}
```

## Action Mapping

| Old Type | New Action | Description |
|----------|------------|-------------|
| `check` | `check` | Verify and update delayed orders |
| `schedule` | `schedule` | Schedule single verification |
| `schedule_multiple` | `schedule-multiple` | Schedule multiple verifications |
| `schedule_recurring` | `schedule-recurring` | Schedule recurring verifications |
| `trigger_daily` | `trigger-daily` | Trigger daily check |
| `trigger_frequent` | `trigger-frequent` | Trigger frequent check |

## Benefits of New Pattern

1. **Consistency**: Matches delivery handle pattern
2. **Clarity**: Explicit action parameter
3. **Validation**: Better parameter validation per action
4. **Documentation**: Comprehensive API documentation
5. **Maintainability**: Easier to extend and modify

## Backward Compatibility

The old polymorphic endpoint has been removed. All clients must migrate to the new action-based endpoint.

## Support

For questions or issues with the migration, please refer to the API documentation or contact the development team.
