import { applyDecorators } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { SyncPaymentsDto } from '../dto/sync-payments.dto';

export function ApiSyncPaymentsWithDocument() {
  return applyDecorators(
    ApiOperation({
      summary: 'Sincronizar pagos con documento de soporte',
      description: `
Proceso completo de sincronización que analiza un documento bancario (comprobante, extracto) 
y lo vincula automáticamente con pagos pendientes de la compañía.

### Flujo de Ejecución

1. **Fase 1 (Paralelo)**:
   - **Agente 1**: Analiza el documento (OCR + IA) y extrae transacciones
   - **PaymentContext**: Consulta pagos candidatos de la compañía

2. **Fase 2 (Secuencial)**:
   - **Agente 2**: Hace matching entre transacciones del documento y pagos candidatos

### Criterios de Matching
- **Monto exacto** (40 puntos)
- **Número de cuenta** (30 puntos)
- **NIT/CC** (20 puntos)
- **Nombre beneficiario** (10 puntos)

Score ≥70 = **High Confidence Match**
      `,
    }),
    ApiBody({ type: SyncPaymentsDto }),
    ApiResponse({
      status: 201,
      description: 'Sincronización completada exitosamente',
    }),
    ApiResponse({
      status: 400,
      description: 'Bad Request - URL inválida, formato no soportado, o compañía no encontrada',
    }),
    ApiResponse({
      status: 500,
      description: 'Error interno al procesar el documento o realizar el matching',
    }),
  );
}
