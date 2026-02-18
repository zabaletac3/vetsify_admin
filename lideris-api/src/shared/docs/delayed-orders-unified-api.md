# API Unificada de Órdenes Retrasadas

## Resumen

Se ha implementado un sistema unificado para manejar todas las operaciones relacionadas con órdenes retrasadas, aplicando el patrón de polimorfismo para reducir la complejidad y duplicación de código.

## Endpoints Anteriores (Obsoletos)

Los siguientes endpoints han sido reemplazados por el nuevo endpoint unificado:

- `POST /api/v1/purchase-order/check-delayed-orders`
- `POST /api/v1/purchase-order/schedule-delayed-check`
- `POST /api/v1/purchase-order/schedule-multiple-delayed-checks`
- `POST /api/v1/purchase-order/schedule-recurring-delayed-check`
- `POST /api/v1/purchase-order/trigger-daily-check`
- `POST /api/v1/purchase-order/trigger-frequent-check`

## Nuevo Endpoint Unificado

### `POST /api/v1/purchase-order/delayed-orders/execute`

Ejecuta operaciones unificadas de órdenes retrasadas usando polimorfismo.

#### Parámetros del Body

```typescript
{
  type: DelayedOrdersOperationType,  // Tipo de operación
  companyId?: string,                // ID de empresa (opcional para verificación)
  companyIds?: string[],            // Array de IDs de empresas (solo para operaciones múltiples)
  delayMinutes?: number,            // Retraso en minutos (solo para programación)
  intervalMinutes?: number,         // Intervalo en minutos (solo para programación recurrente)
  maxExecutions?: number            // Máximo de ejecuciones (solo para programación recurrente)
}
```

#### Tipos de Operación Disponibles

1. **CHECK** - Verificar órdenes retrasadas
   - Parámetros requeridos: ninguno
   - Parámetros opcionales: `companyId`
   - Descripción: Verifica y actualiza el estado de órdenes retrasadas

2. **SCHEDULE** - Programar verificación única
   - Parámetros requeridos: `companyId`
   - Parámetros opcionales: `delayMinutes`
   - Descripción: Programa una verificación única de órdenes retrasadas

3. **SCHEDULE_MULTIPLE** - Programar verificaciones múltiples
   - Parámetros requeridos: `companyIds`
   - Parámetros opcionales: `delayMinutes`
   - Descripción: Programa verificaciones múltiples de órdenes retrasadas

4. **SCHEDULE_RECURRING** - Programar verificación recurrente
   - Parámetros requeridos: `companyId`
   - Parámetros opcionales: `intervalMinutes`, `maxExecutions`
   - Descripción: Programa verificaciones recurrentes de órdenes retrasadas

5. **TRIGGER_DAILY** - Activar verificación diaria
   - Parámetros requeridos: ninguno
   - Parámetros opcionales: ninguno
   - Descripción: Activa manualmente la verificación diaria de órdenes retrasadas

6. **TRIGGER_FREQUENT** - Activar verificación frecuente
   - Parámetros requeridos: ninguno
   - Parámetros opcionales: ninguno
   - Descripción: Activa manualmente la verificación frecuente de órdenes retrasadas

### `GET /api/v1/purchase-order/delayed-orders/operations`

Obtiene información sobre los tipos de operaciones disponibles para órdenes retrasadas.

## Ejemplos de Uso

### 1. Verificar todas las órdenes retrasadas

```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "check"
}
```

### 2. Verificar órdenes retrasadas de una empresa específica

```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "check",
  "companyId": "507f1f77bcf86cd799439011"
}
```

### 3. Programar verificación única con retraso

```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "schedule",
  "companyId": "507f1f77bcf86cd799439011",
  "delayMinutes": 30
}
```

### 4. Programar verificaciones múltiples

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

### 5. Programar verificación recurrente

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

### 6. Activar verificación diaria manualmente

```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "trigger_daily"
}
```

### 7. Activar verificación frecuente manualmente

```bash
POST /api/v1/purchase-order/delayed-orders/execute
Content-Type: application/json

{
  "type": "trigger_frequent"
}
```

## Respuestas

Todas las operaciones devuelven una respuesta unificada con la siguiente estructura:

```typescript
{
  success: boolean;
  message: string;
  timestamp: string;
  operationType: DelayedOrdersOperationType;
  data: object; // Datos específicos según el tipo de operación
}
```

### Ejemplo de Respuesta para CHECK

```json
{
  "success": true,
  "message": "Verificación de órdenes retrasadas completada exitosamente",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "operationType": "check",
  "data": {
    "totalChecked": 25,
    "updatedToDelayed": 3,
    "alreadyDelayed": 2,
    "onTime": 20,
    "details": [
      {
        "orderId": "507f1f77bcf86cd799439011",
        "serial": "PO-2024-001",
        "status": "delayed",
        "estimatedDelivery": "2024-01-10T00:00:00.000Z",
        "daysOverdue": 5
      }
    ]
  }
}
```

## Beneficios del Diseño Unificado

1. **Reducción de Endpoints**: De 6 endpoints a 2 endpoints principales
2. **Polimorfismo**: Un solo método maneja diferentes tipos de operaciones
3. **Validación Centralizada**: Validación unificada de parámetros
4. **Mantenibilidad**: Código más fácil de mantener y extender
5. **Consistencia**: Respuestas consistentes para todas las operaciones
6. **Documentación**: Documentación unificada y clara

## Migración

Para migrar del sistema anterior al nuevo sistema unificado:

1. Reemplazar las llamadas a los endpoints individuales por llamadas al endpoint unificado
2. Ajustar el body de la petición para incluir el campo `type`
3. Actualizar el manejo de respuestas para usar la estructura unificada
4. Usar el endpoint de operaciones disponibles para obtener información dinámica

## Validaciones

El sistema incluye validaciones automáticas:

- Validación de tipos de operación
- Validación de parámetros requeridos según el tipo de operación
- Validación de rangos de valores (delayMinutes, intervalMinutes, etc.)
- Validación de formatos de IDs de empresa
