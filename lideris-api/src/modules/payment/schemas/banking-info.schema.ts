import { Prop, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';

@Schema({ _id: false })
export class BankingInfo {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  bankName: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  accountNumber: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  accountType: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  accountHolder?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  bankReference?: string;

  @ApiProperty({ type: Date, required: false })
  @Prop({ type: Date, required: false })
  transactionDate?: Date;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  bankFileUrl?: string;

  @ApiProperty({ type: Boolean, required: false, default: false })
  @Prop({ type: Boolean, required: false, default: false })
  automaticFileGenerated?: boolean;
}
