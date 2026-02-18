import { ApiProperty } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import { Types } from 'mongoose';

export class PurchaseOrderMetricsDto {
  @ApiProperty({ type: Date, required: false, example: new Date() })
  startDate?: Date;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  endDate?: Date;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  departmentId?: string;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  areaId?: string;

  @ApiProperty({
    type: String,
    required: false,
    enum: PurchaseOrderStatus,
    example: PurchaseOrderStatus.new,
  })
  status?: PurchaseOrderStatus;
}
