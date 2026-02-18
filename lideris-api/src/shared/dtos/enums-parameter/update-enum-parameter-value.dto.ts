import { ApiProperty } from '@nestjs/swagger';
import { EnumParameterAction } from '@shared/enum/enum-parameter.enum';
import { Types } from 'mongoose';

export default class UpdateEnumParameterValueDto {
  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  companyId?: Types.ObjectId;

  @ApiProperty({ type: Types.ObjectId, required: false, example: new Types.ObjectId() })
  valueId?: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'nurse' })
  value: string;

  @ApiProperty({ type: Boolean, required: false, example: false })
  isDefault?: boolean;

  @ApiProperty({
    type: String,
    enum: EnumParameterAction,
    required: true,
    example: EnumParameterAction.AGREGATE,
  })
  action: EnumParameterAction;
}
