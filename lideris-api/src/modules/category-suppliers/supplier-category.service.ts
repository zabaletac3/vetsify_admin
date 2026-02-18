import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types, isValidObjectId } from 'mongoose';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import {
  SupplierCategory,
  SupplierCategoryDocument,
} from '@shared/schemas/category-supplier.schema';
import { CreateSupplierCategoryDto } from '@shared/dtos/category-suppliers/create-supplier-category.dto';
import { UpdateSupplierCategoryDto } from '@shared/dtos/category-suppliers/update-supplier-category.dto';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { CategoryStatus } from '@shared/enum/categories-suppliers.enum';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';

@Injectable()
export class SupplierCategoryService {
  constructor(
    @InjectModel(SupplierCategory.name)
    private readonly categoryModel: Model<SupplierCategoryDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  async create(dto: CreateSupplierCategoryDto): Promise<SupplierCategory> {
    try {
      await ValidateUniqueFields.validateUniqueFields(this.categoryModel, dto);

      await this.existsCompany(dto.companyId);

      const toCreate: Partial<SupplierCategory> = {
        ...dto,
        companyId: dto.companyId ? new Types.ObjectId(dto.companyId) : undefined,
      };

      return await this.categoryModel.create(toCreate);
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('The supplier category already exists');
      }
      console.error('Error', error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async findAll(
    pagination: PaginationDto,
    search?: string,
    companyId?: string,
  ): Promise<{
    result: PaginationResponseDto<SupplierCategory>;
    total: number;
    totalActive: number;
    totalUnassigned: number;
  }> {
    const { skip = 0, limit = 10 } = pagination;

    const filter: FilterQuery<SupplierCategory> = { deletedAt: null };

    if (companyId && isValidObjectId(companyId)) {
      filter.companyId = new Types.ObjectId(companyId);
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i');

      const stringFields = ['name', 'description', 'type', 'status'];

      filter['$or'] = stringFields.map((field) => ({ [field]: { $regex: regex } }));
    }

    const [categories, totalFilter, total, totalActive, totalUnassigned] = await Promise.all([
      this.categoryModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).lean(),
      this.categoryModel.countDocuments(filter),
      this.categoryModel.countDocuments({
        companyId: companyId ? new Types.ObjectId(companyId) : undefined,
        deletedAt: null,
      }),
      this.categoryModel.countDocuments({ ...filter, status: CategoryStatus.ACTIVE }),
      this.countCategoriesWithoutSuppliers(companyId),
    ]);

    // Obtener el conteo de proveedores por categoría
    const categoriesWithSupplierCount = await Promise.all(
      categories.map(async (category) => {
        const suppliersCount = await this.supplierModel.countDocuments({
          category: category._id,
          deletedAt: null,
        });

        return {
          ...category,
          suppliersCount,
        };
      }),
    );

    try {
      return {
        result: paginateDataUtil(categoriesWithSupplierCount, totalFilter, { skip, limit }),
        total,
        totalActive,
        totalUnassigned,
      };
    } catch (error) {
      throw new BadRequestException('Error to get supplier categories');
    }
  }

  /**
   * Cuenta el número de categorías que no tienen proveedores asignados
   */
  async countCategoriesWithoutSuppliers(companyId?: string): Promise<number> {
    const filter: FilterQuery<SupplierCategory> = { deletedAt: null };

    if (companyId && Types.ObjectId.isValid(companyId)) {
      filter.companyId = new Types.ObjectId(companyId);
    }

    const categories = await this.categoryModel.find(filter);

    if (!categories || categories.length === 0) {
      return 0;
    }

    let count = 0;

    for (const category of categories) {
      const suppliersCount = await this.supplierModel.countDocuments({
        category: category._id,
        deletedAt: null,
      });

      if (suppliersCount === 0) {
        count++;
      }
    }

    return count;
  }

  async findById(id: string): Promise<SupplierCategory | null> {
    try {
      return await this.categoryModel.findById(id);
    } catch (error) {
      throw new BadRequestException('Supplier category not found');
    }
  }

  async update(id: string, dto: UpdateSupplierCategoryDto): Promise<SupplierCategory> {
    try {
      return await this.categoryModel.findByIdAndUpdate(id, dto, { new: true });
    } catch (error) {
      if (error.code === 11000) {
        throw new BadRequestException('A category with that name already exists');
      }
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const categoryId = new Types.ObjectId(id);

      const suppliers = await this.supplierModel.find({
        category: categoryId,
        deletedAt: null,
      });

      if (suppliers.length > 0) {
        await Promise.all(
          suppliers.map((supplier) =>
            this.supplierModel.updateOne(
              { _id: supplier._id },
              { $pull: { category: categoryId } },
            ),
          ),
        );
      }

      // Marcar la categoría como eliminada
      await this.categoryModel.findByIdAndUpdate(id, {
        deletedAt: new Date(),
        status: CategoryStatus.ELIMINATED,
      });
    } catch (error) {
      throw error;
    }
  }

  async findSuppliersAssignedToCategory(
    categoryId: string,
    page: number = 1,
    limit: number = 10,
    search?: string,
  ): Promise<{
    total: number;
    data: any[];
    page: number;
    limit: number;
  }> {
    try {
      // Validar que el ID es válido antes de buscar
      if (!Types.ObjectId.isValid(categoryId)) {
        throw new NotFoundException('Category not found');
      }

      // Verificar que la categoría existe
      const category = await this.categoryModel.findById(categoryId);

      if (!category) {
        throw new NotFoundException('Category not found');
      }

      // Usar un filtro tipado
      const filter: Record<string, unknown> = {
        category: new Types.ObjectId(categoryId),
        deletedAt: null,
      };

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { identificationNumber: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }

      const skip = (page - 1) * limit;

      const [total, suppliers] = await Promise.all([
        this.supplierModel.countDocuments(filter),
        this.supplierModel
          .find(filter)
          .select('_id name identificationNumber email state contactPhone address createdAt')
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
      ]);

      // Formateamos los datos para la respuesta con fecha de asignación
      const formattedSuppliers = suppliers.map((supplier) => {
        const data = supplier.toJSON ? supplier.toJSON() : supplier;

        return {
          id: data._id.toString(),
          name: data.name,
          identificationNumber: data.identificationNumber,
          email: data.contactInformation?.[0]?.email ?? null,
          state: data.state,
          contactPhone: data.contactPhone,
          address: data.address,
          assignedDate: data['createdAt'] || new Date().toISOString(),
        };
      });

      return {
        total,
        data: formattedSuppliers,
        page,
        limit,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Error to get suppliers assigned to category');
    }
  }

  private async existsCompany(companyId: string): Promise<void> {
    const company = await this.companyModel.exists({ _id: companyId }).lean();

    if (!company) {
      throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
    }
  }
}
