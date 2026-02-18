import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema } from '@nestjs/mongoose';

@Schema({ _id: false })
export class ContactInformation {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  area: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  city?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  address?: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  extensionNumber?: string;

  @ApiProperty({ type: String, required: true })
  @Prop({
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  })
  email: string;

  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  phone: string;

  @ApiProperty({ type: Boolean, required: false })
  @Prop({ type: Boolean, required: false, default: false })
  isPrimary?: boolean;
}
