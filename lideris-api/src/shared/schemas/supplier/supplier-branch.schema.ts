import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema } from '@nestjs/mongoose';

@Schema({ _id: false })
export class Branch {
  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  name: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  address: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  phone: string;

  @ApiProperty({ type: String, required: false })
  @Prop({ type: String, required: false })
  email: string;
}
