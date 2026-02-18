import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';

@Injectable()
export class SupplierCategoriesService {
  constructor(
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
  ) {}

  async findCategoriesBySupplier(supplierId: string) {
    try {
      const supplier = await this.supplierModel.findById(supplierId).populate('category');

      if (!supplier) throw new NotFoundException('Supplier not found');

      return supplier.category;
    } catch (error) {
      throw new BadRequestException('Error finding categories by supplier');
    }
  }

  async removeCategory(supplierId: string, categoryId: string) {
    try {
      const supplier = await this.supplierModel.findById(supplierId);

      if (!supplier) throw new NotFoundException('Supplier not found');

      supplier.category = supplier.category.filter((catId: any) => catId.toString() !== categoryId);
      await supplier.save();

      return supplier;
    } catch (error) {
      throw new BadRequestException('Error removing category from supplier');
    }
  }
}
