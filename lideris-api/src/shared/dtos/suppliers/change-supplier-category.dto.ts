import { ApiProperty } from '@nestjs/swagger';
import { TypeQuery } from '@shared/enum/generic.enum';
import { Types } from 'mongoose';

export default class ChangeSupplierCategoryDto {
  @ApiProperty({
    type: String,
    required: true,
    example: new Types.ObjectId(),
  })
  categoryId: string;

  @ApiProperty({ type: String, enum: TypeQuery, required: true, example: TypeQuery.addItems })
  type: string;
}
