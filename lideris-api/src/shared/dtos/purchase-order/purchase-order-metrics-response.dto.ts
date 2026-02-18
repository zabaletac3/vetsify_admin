import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';

export class StatusMetricsDto {
  @ApiProperty({ type: Number, description: 'Cantidad de órdenes en este estado' })
  count: number;

  @ApiProperty({ type: Number, description: 'Monto total en dinero para este estado' })
  totalAmount: number;

  @ApiProperty({ type: Number, description: 'Porcentaje del total de órdenes' })
  percentage: number;
}

export class DailyHistoryDto {
  @ApiProperty({ type: Date, description: 'Fecha del día' })
  date: Date;

  @ApiProperty({ type: Number, description: 'Cantidad de órdenes creadas en este día' })
  ordersCount: number;

  @ApiProperty({ type: Number, description: 'Monto total gastado en este día' })
  totalAmount: number;

  @ApiProperty({
    type: 'object',
    description: 'Cantidad de órdenes por estado en este día',
    additionalProperties: { type: 'number' },
  })
  statusCounts: Record<PurchaseOrderStatus, number>;

  @ApiProperty({
    type: 'object',
    description: 'Monto gastado por estado en este día',
    additionalProperties: { type: 'number' },
  })
  statusAmounts: Record<PurchaseOrderStatus, number>;
}

export class PurchaseOrderMetricsResponseDto {
  @ApiProperty({ type: Date, description: 'Fecha de inicio del período' })
  startDate: Date;

  @ApiProperty({ type: Date, description: 'Fecha de fin del período' })
  endDate: Date;

  @ApiProperty({ type: Number, description: 'Total de órdenes de compra en el período' })
  totalOrders: number;

  @ApiProperty({ type: Number, description: 'Monto total gastado en el período' })
  totalAmount: number;

  @ApiProperty({
    type: 'object',
    description: 'Métricas por estado de orden de compra',
    additionalProperties: {
      $ref: '#/components/schemas/StatusMetricsDto',
    },
  })
  statusMetrics: Record<PurchaseOrderStatus, StatusMetricsDto>;

  @ApiProperty({
    type: [DailyHistoryDto],
    description: 'Historial diario de órdenes de compra para gráficas',
  })
  dailyHistory: DailyHistoryDto[];

  @ApiProperty({ type: String, required: false, description: 'ID del departamento filtrado' })
  departmentId?: string;

  @ApiProperty({ type: String, required: false, description: 'ID del área filtrada' })
  areaId?: string;
}
