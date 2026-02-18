import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema } from '@nestjs/mongoose';
import { BankAccountType } from '@shared/enum/supplier.enum';

@Schema({ _id: false })
export class BankInformation {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  bankAccount: string;
  @ApiProperty({ type: String, required: true, enum: BankAccountType })
  @Prop({ type: String, required: true, enum: BankAccountType })
  bankAccountType: BankAccountType;
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  bankNumber: string;
  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  certificateBank?: string;
}
