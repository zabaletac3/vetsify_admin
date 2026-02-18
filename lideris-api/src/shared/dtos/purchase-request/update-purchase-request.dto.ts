import { ApiProperty } from '@nestjs/swagger';
import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { Types } from 'mongoose';

import { CreateItemPurchaseDto, CreateEvidenceDto } from './create-purchase-request.dto';

export class UpdatePurchaseRequestDto {
  @ApiProperty({ type: String, required: false })
  title?: string;

  @ApiProperty({ type: String, required: false })
  description?: string;

  @ApiProperty({ type: [CreateItemPurchaseDto], required: false })
  items?: CreateItemPurchaseDto[];

  @ApiProperty({ type: String, required: false })
  department?: string;

  @ApiProperty({ type: String, required: false })
  area?: string;

  @ApiProperty({ type: [CreateEvidenceDto], required: false })
  evidences?: CreateEvidenceDto[];

  @ApiProperty({ type: String, enum: Currency, required: false })
  currency?: Currency;

  @ApiProperty({ type: Boolean, required: false, default: false })
  isUrgent?: boolean;

  @ApiProperty({ type: String, enum: LevelOfPriority, required: false })
  priority?: LevelOfPriority;

  @ApiProperty({
    type: String,
    enum: PurchaseRequestStatus,
    default: PurchaseRequestStatus.new,
    required: false,
  })
  status?: PurchaseRequestStatus;

  @ApiProperty({ type: String, required: false })
  lastReasonRejection?: string;

  @ApiProperty({ type: String, required: false })
  cancelledReason?: string;

  @ApiProperty({ type: String, required: false })
  requestCorrection?: string;

  approvedBy?: Types.ObjectId;

  partiallyApprovedBy?: Types.ObjectId;

  rejectedBy?: Types.ObjectId;

  returnedToCorrectionBy?: Types.ObjectId;

  stockedBy?: Types.ObjectId;

  requestReviewBy?: Types.ObjectId;
}
