import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, Types } from 'mongoose';

export enum ProcessStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export class QuotationProceesDto {
  @ApiProperty({ type: String, required: true, example: 'https://example.com/quotation.pdf' })
  url: string;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  purchaseRequestId: string;
}

export class QuotationCompareDto {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  prePurchaseOrderId: string;
}

export type QuotationProcessDocument = HydratedDocument<QuotationProcess>;

@Schema({ timestamps: true })
export class QuotationProcess {
  @Prop({ required: true /* unique: true */ })
  processId: string;

  @Prop({ required: true })
  fileUrl: string;

  @Prop({
    type: String,
    enum: ProcessStatus,
    default: ProcessStatus.PENDING,
  })
  status: ProcessStatus;

  @Prop({ type: Object, default: null })
  aiResponse: any;

  @Prop({ type: String, default: null })
  error: string;

  @Prop({ type: Number, default: 0 })
  progress: number;

  @Prop({ type: Date, default: null })
  startedAt: Date;

  @Prop({ type: Date, default: null })
  completedAt: Date;
}

export const QuotationProcessSchema = SchemaFactory.createForClass(QuotationProcess);
