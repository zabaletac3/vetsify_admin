# Documentación Técnica: Módulo de Pagos

Guía de integración del módulo de pagos enfocada en flujos de trabajo, estados, y comunicación en tiempo real.

---

## 📋 Índice

1. [Arquitectura General](#arquitectura-general)
2. [Endpoints](#endpoints)
3. [Máquina de Estados](#máquina-de-estados)
4. [Flujos de Trabajo](#flujos-de-trabajo)
5. [WebSocket (Tiempo Real)](#websocket-tiempo-real)
6. [Manejo de Errores](#manejo-de-errores)

---

## 🏗️ Arquitectura General

### Componentes

- **REST API**: 3 endpoints principales (listar, detalle, acciones)
- **WebSocket Gateway**: Namespace `/payments` para procesos asíncronos
- **Queue (BullMQ)**: Procesamiento en background de tareas pesadas
- **AI Services**: Análisis de documentos y matching automático de pagos

### Flujo General

```
Cliente → POST /payments/handle → Handler Service → Action Service → BD
                                                    ↓
                                              WebSocket Gateway → Cliente
```

---

## 🔌 Endpoints

### 1. Listar Pagos
`GET /v1/payments/company/:companyId`

Obtiene pagos con filtros y paginación. Ver Swagger para parámetros completos.

**Respuesta incluye:**
- Lista de pagos paginada
- Métricas: `toManage`, `overdue`, `managed`, `inManagement`

---

### 2. Detalle de Pago
`GET /v1/payments/:id`

Obtiene un pago con historial y ejecuciones paginadas. Ver Swagger para query params.

---

### 3. Ejecutar Acciones
`POST /v1/payments/handle`

**Endpoint centralizado** para todas las acciones sobre pagos.

**Body:**
```json
{
  "action": "approve_total | approve_partial | schedule | execute_payment | match_payment_with_agent",
  "payload": { /* específico según acción */ }
}
```

**Validaciones automáticas:**
- ✅ Verifica que la acción sea permitida en el estado actual
- ✅ Valida transiciones de estado
- ✅ Valida montos y saldos

---

## 🔄 Máquina de Estados

### Estados del Pago

```
PENDING (inicial)
  ↓
APPROVED_TOTAL / APPROVED_PARTIAL
  ↓
SCHEDULED (opcional)
  ↓
IN_ACCOUNTING_REVIEW (opcional)
  ↓
RETENTION_APPLIED (opcional)
  ↓
PENDING_TREASURY_PAYMENT
  ↓
PAYMENT_EXECUTED / PARTIALLY_EXECUTED
  ↓
PAID / PARTIALLY_PAID
  ↓
COMPLETED
```

### Transiciones Clave

| Estado Actual | Acciones Permitidas |
|--------------|---------------------|
| `pending` | `approve_total`, `approve_partial`, `reject`, `cancel` |
| `approved_total` | `schedule`, `send_to_accounting`, `send_to_treasury`, `execute_payment` |
| `scheduled` | `send_to_treasury`, `cancel` |
| `pending_treasury_payment` | `execute_payment`, `generate_bank_file` |
| `payment_executed` | (estado final) |

**⚠️ Importante:** El sistema rechaza automáticamente acciones no permitidas con error `ACTION_NOT_ALLOWED`.

Ver archivo `constants/payment-transitions.ts` para la matriz completa de transiciones.

---

## 🎯 Flujos de Trabajo

### Flujo 1: Aprobación y Ejecución Simple

```
1. CEO aprueba el pago
   POST /payments/handle
   { "action": "approve_total", "payload": { ... } }
   
2. Tesorero ejecuta el pago
   POST /payments/handle
   { "action": "execute_payment", "payload": { ... } }
   
Estado final: PAYMENT_EXECUTED
```

---

### Flujo 2: Aprobación Parcial Incremental

```
1. Primera aprobación parcial (60%)
   POST /payments/handle
   { "action": "approve_partial", "payload": { approvedAmount: 600000 } }
   Estado: APPROVED_PARTIAL
   
2. Segunda aprobación (40% restante)
   POST /payments/handle
   { "action": "approve_total", "payload": { approvedAmount: 400000 } }
   Estado: APPROVED_TOTAL
```

**Validaciones:**
- La suma de aprobaciones no puede exceder el monto total
- `approve_total` requiere que se complete el 100%
- `approve_partial` requiere que quede saldo pendiente

---

### Flujo 3: Pago Programado

```
1. Aprobar pago
   POST /payments/handle
   { "action": "approve_total", "payload": { ... } }
   
2. Programar fecha
   POST /payments/handle
   { "action": "schedule", "payload": { scheduledPaymentDate: "2026-03-15" } }
   Estado: SCHEDULED
   
3. Ejecutar en la fecha programada
   POST /payments/handle
   { "action": "execute_payment", "payload": { ... } }
```

---

### Flujo 4: Ejecución Parcial Múltiple

```
Pago aprobado: $1,000,000

1. Primera ejecución ($600,000)
   POST /payments/handle
   { "action": "execute_payment", "payload": { amount: 600000 } }
   Estado: PARTIALLY_EXECUTED
   pendingExecutionBalance: 400000
   
2. Segunda ejecución ($400,000)
   POST /payments/handle
   { "action": "execute_payment", "payload": { amount: 400000 } }
   Estado: PAYMENT_EXECUTED
   pendingExecutionBalance: 0
```

**Seguimiento:**
- Cada ejecución se guarda en el array `executions[]`
- Cada ejecución tiene su propio serial (`EXE-XXXXX`)
- El campo `executedAmount` es la suma de todas las ejecuciones

---

### Flujo 5: Matching Automático con IA (Asíncrono)

Este flujo requiere **WebSocket** para recibir resultados.

```
1. Conectar WebSocket
   const socket = io('/payments', { auth: { token } });

2. Iniciar proceso de matching
   POST /payments/handle
   {
     "action": "match_payment_with_agent",
     "payload": {
       "documentUrl": "https://s3.../comprobante.pdf",
       "companyId": "67fd2a95...",
       "lookbackDays": 90
     }
   }
   
   Respuesta: { "processId": "uuid-v4", "jobId": "..." }

3. Suscribirse al proceso
   socket.emit('subscribe-process', { processId });

4. Escuchar eventos
   socket.on('processing-started', () => { /* mostrar loader */ });
   socket.on('processing-completed', (data) => { /* mostrar resultados */ });
   socket.on('processing-error', (data) => { /* mostrar error */ });
```

**Proceso interno (automático):**
1. **Document Analyzer AI**: Extrae transacciones del documento
2. **Payment Context**: Busca pagos candidatos en BD
3. **Matching Agent AI**: Compara y encuentra coincidencias

**Resultado:**
```json
{
  "summary": {
    "matchedTransactions": 4,
    "unmatchedTransactions": 1,
    "highConfidenceMatches": 3
  },
  "matchedPayments": [
    {
      "paymentId": "...",
      "serial": "PAY-A1B2",
      "confidenceScore": 95,
      "matchReasons": ["exact_amount_match", "beneficiary_name_match"]
    }
  ],
  "unmatchedPayments": [ ... ]
}
```

---

## 🔌 WebSocket (Tiempo Real)

### Conexión

```typescript
import { io } from 'socket.io-client';

const socket = io('http://api-url/payments', {
  auth: { token: 'jwt-token' },
  transports: ['websocket', 'polling']
});

socket.on('connection:success', (data) => {
  console.log('Conectado:', data.message);
});
```

### Suscripción a Procesos

```typescript
socket.emit('subscribe-process', { processId: 'uuid-v4' });

socket.on('subscribed:payment', (data) => {
  console.log('Suscrito a:', data.processId);
});
```

### Eventos del Servidor

| Evento | Cuándo se emite | Payload |
|--------|----------------|---------|
| `processing-started` | Worker inicia el job | `{ processId, timestamp }` |
| `processing-completed` | Proceso finaliza OK | `{ processId, result, timestamp }` |
| `processing-error` | Proceso falla | `{ processId, error, timestamp }` |

---

## ❌ Manejo de Errores

### Errores Comunes

#### 1. ACTION_NOT_ALLOWED
```
ACTION_NOT_ALLOWED: execute_payment not allowed in state pending. 
Allowed actions: [approve_total, approve_partial, reject, cancel]
```
**Causa:** Acción no permitida en el estado actual  
**Solución:** Verificar estado del pago y acciones permitidas

---

#### 2. APPROVED_AMOUNT_EXCEEDS_PAYMENT_AMOUNT
```
Total approved (1200000) exceeds registered payment amount (1000000)
```
**Causa:** Suma de aprobaciones excede el total de la factura  
**Solución:** Ajustar monto a aprobar

---

#### 3. EXECUTION_EXCEEDS_APPROVED
```
Cannot execute 600000, only 300000 available 
(Approved: 800000, Already executed: 500000)
```
**Causa:** Intento de ejecutar más del saldo aprobado pendiente  
**Solución:** Verificar `pendingExecutionBalance`

---

#### 4. INCONSISTENT_ACTION
```
Action is APPROVE_TOTAL but payment will not be fully approved. 
Remaining: 200000
```
**Causa:** Usar `approve_total` sin completar el 100%  
**Solución:** Usar `approve_partial` o ajustar monto

---

#### 5. PAYMENTS_NOT_FOUND
```
PAYMENTS_NOT_FOUND: 69354510a261412210144444
```
**Causa:** ID de pago no existe  
**Solución:** Verificar IDs

---

#### 6. DUPLICATE_PAYMENT_IDS
```
DUPLICATE_PAYMENT_IDS: 69354510a261412210144444
```
**Causa:** IDs duplicados en el mismo request  
**Solución:** Eliminar duplicados

---

#### 7. SCHEDULED_DATE_CANNOT_BE_IN_PAST
```
SCHEDULED_DATE_CANNOT_BE_IN_PAST: 69354510a261412210144444
```
**Causa:** Fecha programada en el pasado  
**Solución:** Usar fecha futura

---

## 📊 Datos Clave del Pago

### Campos de Seguimiento Financiero

```typescript
{
  // Montos
  "totalInvoiceAmount": 1000000,      // Total de la factura
  "approvedAmount": 800000,           // Aprobado acumulado
  "pendingApprovalBalance": 200000,   // Pendiente de aprobar
  "executedAmount": 500000,           // Ejecutado acumulado
  "pendingExecutionBalance": 300000,  // Pendiente de ejecutar
  "netPaymentAmount": 950000,         // Neto a pagar (con retenciones)
  
  // Estado
  "status": "partially_executed",
  
  // Historial (array)
  "history": [
    {
      "eventType": "approved",
      "timestamp": "2026-02-11T14:30:00Z",
      "performedBy": ObjectId,
      "metadata": { /* detalles del evento */ }
    }
  ],
  
  // Ejecuciones (array)
  "executions": [
    {
      "serial": "EXE-X1Y2",
      "amount": 500000,
      "remainingAmount": 300000,
      "executedAt": "2026-03-10T10:00:00Z",
      "reference": "TRF-12345"
    }
  ]
}
```

### Tipos de Eventos (PaymentEventType)

**CEO:** `approved`, `partial_approved`, `scheduled`, `rejected`, `cancelled`  
**Contador:** `sent_to_accounting`, `retention_applied`, `sent_to_treasury`  
**Tesorero:** `payment_executed`, `verified`, `paid`, `bank_error`  

Ver `enums/payment.enum.ts` para lista completa.

---

## 💻 Ejemplo de Integración React

### Aprobar Pago

```typescript
const approvePayment = async (paymentId: string, amount: number) => {
  try {
    const response = await fetch('/v1/payments/handle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        action: 'approve_total',
        payload: {
          payments: [{ paymentId, approvedAmount: amount }],
          comments: 'Approved from dashboard'
        }
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    return await response.text();
  } catch (error) {
    console.error('Error:', error.message);
    throw error;
  }
};
```

### WebSocket para Matching

```typescript
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

function usePaymentMatcher() {
  const [socket, setSocket] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const newSocket = io('/payments', {
      auth: { token: localStorage.getItem('token') }
    });
    setSocket(newSocket);
    return () => newSocket.close();
  }, []);

  const startMatching = async (documentUrl, companyId) => {
    setLoading(true);
    
    // Iniciar proceso
    const res = await fetch('/v1/payments/handle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'match_payment_with_agent',
        payload: { documentUrl, companyId, lookbackDays: 90 }
      })
    });
    
    const { processId } = await res.json();
    
    // Suscribirse
    socket.emit('subscribe-process', { processId });
    
    // Escuchar resultado
    socket.on('processing-completed', (data) => {
      setResult(data.result);
      setLoading(false);
    });
    
    socket.on('processing-error', (data) => {
      console.error(data.error);
      setLoading(false);
    });
  };

  return { startMatching, result, loading };
}
```

---

## 🔐 Permisos por Rol

| Rol | Acciones Principales |
|-----|---------------------|
| **CEO** | Aprobar, rechazar, cancelar, programar |
| **Contador** | Aplicar retenciones, enviar a tesorería |
| **Tesorero** | Ejecutar pagos, verificar, generar archivos bancarios |
| **Auditor** | Verificar pagos completados |

Ver `constants/payment-transitions.ts` para matriz completa de permisos.

---

## 📝 Notas Importantes

1. **Seriales automáticos**: `PAY-XXXXX` (pagos), `EXE-XXXXX` (ejecuciones), `EVT-XXXXX` (eventos)
2. **Validación estricta**: No se pueden forzar transiciones inválidas
3. **Historial completo**: Cada acción genera un evento con metadata
4. **WebSocket obligatorio**: Para acciones asíncronas como `match_payment_with_agent`
5. **Swagger**: Para detalles de campos y validaciones de cada endpoint

---

## 📚 Referencias

- **Transiciones**: `src/modules/payment/constants/payment-transitions.ts`
- **Enums**: `src/modules/payment/enums/`
- **Validaciones**: `src/modules/payment/joi-validation.ts`
- **Swagger**: `/api/docs` (documentación interactiva)
