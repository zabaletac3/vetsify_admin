import { Prop, SchemaFactory, Schema } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { SalaryType } from '@shared/enum/salary-config.enum';

@Schema({ _id: false })
export class VariableEventRate {
  @ApiProperty({ type: String, required: true })
  @Prop({ type: String, required: true })
  procedureId: string;

  @ApiProperty({ type: Number, required: true })
  @Prop({ type: Number, required: true })
  rate: number;
}

@Schema({
  timestamps: true,
  collection: 'salary_configs',
})
export class SalaryConfig {
  @ApiProperty({
    type: String,
    required: true,
    example: 'Salario fijo',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: true, example: SalaryType.FIXED })
  @Prop({
    type: String,
    enum: SalaryType,
    required: true,
  })
  salaryType: SalaryType;

  @ApiProperty({ type: Number, required: false, example: 3000 })
  @Prop({ type: Number })
  fixedAmount: number;

  @ApiProperty({ type: Number, required: false, example: 50 })
  @Prop({ type: Number })
  variableRate: number;

  @ApiProperty({
    type: [VariableEventRate],
    example: [
      { eventType: 'event1', rate: 100 },
      { eventType: 'event2', rate: 200 },
    ],
    required: false,
  })
  @Prop({
    type: [VariableEventRate],
    required: false,
    default: [],
  })
  variableByEvent: VariableEventRate[];
}

export const SalaryConfigSchema = SchemaFactory.createForClass(SalaryConfig);
