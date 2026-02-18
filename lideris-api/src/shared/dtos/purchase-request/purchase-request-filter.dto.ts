import { ApiProperty } from '@nestjs/swagger';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { Types } from 'mongoose';

export class PurchaseRequestFilterDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId().toString() })
  companyId: string;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId().toString() })
  userId?: string;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  startDate?: Date;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  endDate?: Date;

  @ApiProperty({ type: String, required: false, example: PurchaseRequestStatus.new })
  status?: string;
}
