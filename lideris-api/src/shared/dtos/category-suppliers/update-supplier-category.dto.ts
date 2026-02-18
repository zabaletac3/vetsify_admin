import { ApiProperty } from '@nestjs/swagger';
import { CategoryStatus, CategoryType } from '@shared/enum/categories-suppliers.enum';

export class UpdateSupplierCategoryDto {
  @ApiProperty({ type: String, required: false })
  name?: string;

  @ApiProperty({ type: String, required: false })
  description?: string;

  @ApiProperty({ enum: CategoryType, required: false })
  type?: CategoryType;

  @ApiProperty({ enum: CategoryStatus, required: false })
  status?: CategoryStatus;
}
