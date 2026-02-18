import { Prop } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { Currency, LevelOfPriority } from '@shared/enum/generic.enum';
import { Contract } from '@shared/schemas/purchase-request.schema';
import { Types } from 'mongoose';

export class CreateEvidenceDto {
  @ApiProperty({ enum: ['video', 'image', 'url', 'document'], required: true })
  type: string;

  @ApiProperty({ type: String, required: false })
  fileUrl?: string;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  documentId?: Types.ObjectId;

  @ApiProperty({ type: String, required: true })
  description: string;

  @ApiProperty({ type: Date, required: true })
  timestamp: Date;
}

export class CreateItemPurchaseDto {
  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId().toString(),
    description:
      'The id of the service. **You must send only one between `idService` or `idProduct`**.',
  })
  idService: string;

  @ApiProperty({
    type: String,
    required: false,
    example: new Types.ObjectId().toString(),
    description:
      'The id of the product. **You must send only one between `idService` or `idProduct`**.',
  })
  idProduct: string;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true, default: 1 })
  quantity: number;
}

export class CreatePurchaseRequestDto {
  @ApiProperty({ type: String, required: false })
  requestBy?: string;

  @ApiProperty({ type: String, required: true })
  companyId: string;

  @ApiProperty({ type: String, required: true })
  title: string;

  @ApiProperty({ type: String, required: true })
  description: string;

  @ApiProperty({ type: [CreateItemPurchaseDto], required: true })
  items: CreateItemPurchaseDto[];

  @ApiProperty({ type: String, required: true })
  department: string;

  @ApiProperty({ type: String, required: true })
  area: string;

  @ApiProperty({ type: [CreateEvidenceDto], required: false })
  evidences?: CreateEvidenceDto[];

  @ApiProperty({ type: String, enum: Currency, required: true })
  currency: Currency;

  @ApiProperty({ type: Boolean, required: false, default: false })
  isUrgent?: boolean;

  @ApiProperty({ type: String, enum: LevelOfPriority, required: false })
  priority?: LevelOfPriority;

  @ApiProperty({ type: Boolean, required: false, default: false })
  hasContract?: boolean;

  @ApiProperty({ type: Boolean, required: false, default: false })
  isContractExtension?: boolean;

  @ApiProperty({ type: Contract, required: false })
  contract?: Contract;

  @ApiProperty({ type: String, required: false })
  previousPurchaseOrderId?: string;
}
