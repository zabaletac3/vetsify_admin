import { ApiProperty } from '@nestjs/swagger';
import { CatalogType } from '@shared/enum/enum-parameter.enum';
import {
  EnumParameterValue,
  EnumParameterValueSchema,
} from '@shared/schemas/enum-parameter.schema';

export default class CreateEnumParameterDto {
  @ApiProperty({
    type: String,
    enum: CatalogType,
    required: true,
    example: CatalogType.EXECUTION_LOCATION,
  })
  name: CatalogType;

  @ApiProperty({ type: String, required: false, example: 'description of the enum parameter' })
  description?: string;

  @ApiProperty({ type: String, required: false, example: '663c41b7f3f6e21b3e84b6b0' })
  companyId?: string;

  @ApiProperty({ type: Boolean, required: false, example: true })
  isDefault?: boolean;

  @ApiProperty({ type: [EnumParameterValueSchema], required: false, example: [] })
  values?: EnumParameterValue[];
}
