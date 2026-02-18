import { ApiProperty } from '@nestjs/swagger';
import { CategoryStatus, CategoryType } from '@shared/enum/categories-suppliers.enum';

export class CreateSupplierCategoryDto {
  @ApiProperty({ type: String, required: true })
  name: string;

  @ApiProperty({ type: String, required: false })
  description?: string;

  @ApiProperty({ enum: CategoryType, default: CategoryType.PRODUCT })
  type: CategoryType;

  @ApiProperty({ enum: CategoryStatus, default: CategoryStatus.ACTIVE })
  status: CategoryStatus;

  @ApiProperty({ type: String, required: true })
  companyId: string;
}
