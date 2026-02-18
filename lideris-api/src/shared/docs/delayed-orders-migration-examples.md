# Ejemplos de Migración - API de Órdenes Retrasadas

## Antes vs Después

### 1. Verificación de Órdenes Retrasadas

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/check-delayed-orders?companyId=507f1f77bcf86cd799439011
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "check",
  "companyId": "507f1f77bcf86cd799439011"
}
```

### 2. Programación de Verificación Única

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/schedule-delayed-check
Content-Type: application/json

{
  "companyId": "507f1f77bcf86cd799439011",
  "delayMinutes": 30
}
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "schedule",
  "companyId": "507f1f77bcf86cd799439011",
  "delayMinutes": 30
}
```

### 3. Programación de Verificaciones Múltiples

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/schedule-multiple-delayed-checks
Content-Type: application/json

{
  "companyIds": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012"
  ],
  "delayMinutes": 15
}
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "schedule_multiple",
  "companyIds": [
    "507f1f77bcf86cd799439011",
    "507f1f77bcf86cd799439012"
  ],
  "delayMinutes": 15
}
```

### 4. Programación de Verificación Recurrente

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/schedule-recurring-delayed-check
Content-Type: application/json

{
  "companyId": "507f1f77bcf86cd799439011",
  "intervalMinutes": 120,
  "maxExecutions": 10
}
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "schedule_recurring",
  "companyId": "507f1f77bcf86cd799439011",
  "intervalMinutes": 120,
  "maxExecutions": 10
}
```

### 5. Activación de Verificación Diaria

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/trigger-daily-check
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "trigger_daily"
}
```

### 6. Activación de Verificación Frecuente

#### ❌ Antes (Endpoint Obsoleto)
```bash
POST /api/v1/purchase-order/trigger-frequent-check
```

#### ✅ Después (Endpoint Unificado)
```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "trigger_frequent"
}
```

## Ejemplos de Código de Migración

### JavaScript/TypeScript

#### Antes
```typescript
// Múltiples funciones para diferentes operaciones
async function checkDelayedOrders(companyId?: string) {
  const url = companyId 
    ? `/api/v1/purchase-order/check-delayed-orders?companyId=${companyId}`
    : '/api/v1/purchase-order/check-delayed-orders';
  
  return fetch(url, { method: 'POST' });
}

async function scheduleDelayedCheck(companyId: string, delayMinutes: number) {
  return fetch('/api/v1/purchase-order/schedule-delayed-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ companyId, delayMinutes })
  });
}

async function triggerDailyCheck() {
  return fetch('/api/v1/purchase-order/trigger-daily-check', {
    method: 'POST'
  });
}
```

#### Después
```typescript
// Una sola función unificada
async function executeDelayedOrdersOperation(operation: DelayedOrdersOperation) {
  return fetch('/api/v1/purchase-order/delayed-orders/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(operation)
  });
}

// Uso específico
const checkResult = await executeDelayedOrdersOperation({
  type: 'check',
  companyId: '507f1f77bcf86cd799439011'
});

const scheduleResult = await executeDelayedOrdersOperation({
  type: 'schedule',
  companyId: '507f1f77bcf86cd799439011',
  delayMinutes: 30
});

const triggerResult = await executeDelayedOrdersOperation({
  type: 'trigger_daily'
});
```

### Python

#### Antes
```python
import requests

def check_delayed_orders(company_id=None):
    url = f"/api/v1/purchase-order/check-delayed-orders"
    params = {"companyId": company_id} if company_id else {}
    return requests.post(url, params=params)

def schedule_delayed_check(company_id, delay_minutes=0):
    url = "/api/v1/purchase-order/schedule-delayed-check"
    data = {"companyId": company_id, "delayMinutes": delay_minutes}
    return requests.post(url, json=data)

def trigger_daily_check():
    url = "/api/v1/purchase-order/trigger-daily-check"
    return requests.post(url)
```

#### Después
```python
import requests

def execute_delayed_orders_operation(operation):
    url = "/api/v1/purchase-order/delayed-orders/execute"
    return requests.post(url, json=operation)

# Uso específico
check_result = execute_delayed_orders_operation({
    "type": "check",
    "companyId": "507f1f77bcf86cd799439011"
})

schedule_result = execute_delayed_orders_operation({
    "type": "schedule",
    "companyId": "507f1f77bcf86cd799439011",
    "delayMinutes": 30
})

trigger_result = execute_delayed_orders_operation({
    "type": "trigger_daily"
})
```

### cURL

#### Antes
```bash
# Verificación
curl -X POST "https://api.example.com/api/v1/purchase-order/check-delayed-orders?companyId=507f1f77bcf86cd799439011"

# Programación
curl -X POST "https://api.example.com/api/v1/purchase-order/schedule-delayed-check" \
  -H "Content-Type: application/json" \
  -d '{"companyId": "507f1f77bcf86cd799439011", "delayMinutes": 30}'

# Activación
curl -X POST "https://api.example.com/api/v1/purchase-order/trigger-daily-check"
```

#### Después
```bash
# Verificación
curl -X POST "https://api.example.com/api/v1/purchase-order/delayed-orders/execute" \
  -H "Content-Type: application/json" \
  -d '{"type": "check", "companyId": "507f1f77bcf86cd799439011"}'

# Programación
curl -X POST "https://api.example.com/api/v1/purchase-order/delayed-orders/execute" \
  -H "Content-Type: application/json" \
  -d '{"type": "schedule", "companyId": "507f1f77bcf86cd799439011", "delayMinutes": 30}'

# Activación
curl -X POST "https://api.example.com/api/v1/purchase-order/delayed-orders/execute" \
  -H "Content-Type: application/json" \
  -d '{"type": "trigger_daily"}'
```

## Ventajas de la Migración

1. **Simplicidad**: Un solo endpoint para todas las operaciones
2. **Consistencia**: Misma estructura de request/response
3. **Mantenibilidad**: Código más fácil de mantener
4. **Extensibilidad**: Fácil agregar nuevos tipos de operación
5. **Documentación**: Documentación unificada y clara
6. **Validación**: Validación centralizada y consistente
