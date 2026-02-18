import { Controller, Get, Delete, Param, Version } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionAction } from '@shared/enum/permission.enum';
import { Permissions } from '@shared/decorators/permission.decorator';

import { SupplierCategoriesService } from './supplier-categories.service';

@ApiTags('suppliers')
@Controller('suppliers/:supplierId/categories')
export class SupplierCategoriesController {
  constructor(private readonly service: SupplierCategoriesService) {}

  @Get()
  @Version('1')
  @Permissions('suppliers', PermissionAction.GET)
  @ApiOperation({ summary: 'Get categories assigned to a supplier' })
  async findCategories(@Param('supplierId') supplierId: string) {
    return this.service.findCategoriesBySupplier(supplierId);
  }

  @Delete(':categoryId')
  @Version('1')
  @Permissions('suppliers', PermissionAction.DELETE)
  @ApiOperation({ summary: 'Remove a category from a supplier' })
  async removeCategory(
    @Param('supplierId') supplierId: string,
    @Param('categoryId') categoryId: string,
  ) {
    return this.service.removeCategory(supplierId, categoryId);
  }
}
