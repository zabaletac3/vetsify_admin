import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Warehouse, WarehouseDocument } from '@shared/schemas/warehouse.schema';
import { Model } from 'mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';

import { CompaniesService } from '../companies/companies.service';
import { UpdateWarehouseDto } from '../../shared/dtos/warehouse/update-warehouse.dto';
import { CreateWarehouseDto } from '../../shared/dtos/warehouse/create-warehouse.dto';

@Injectable()
export class WarehouseService {
  constructor(
    @InjectModel(Warehouse.name)
    private warehouseModel: Model<WarehouseDocument>,
    private readonly companyService: CompaniesService,
  ) {}

  /**
   * Create a new warehouse
   * @param createWarehouseDto - The warehouse data
   * @returns The created warehouse
   */
  async create(createWarehouseDto: CreateWarehouseDto): Promise<Warehouse> {
    try {
      await this.companyService.findCompanyById(createWarehouseDto.companyId.toString());

      return await this.warehouseModel.create(createWarehouseDto);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all warehouses
   * @param pagination - The pagination
   * @param companyId - The company id
   * @returns The found warehouses
   */
  async findAll(
    pagination: PaginationDto,
    companyId: string,
  ): Promise<PaginationResponseDto<Warehouse>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;

      const [warehouses, total] = await Promise.all([
        this.warehouseModel.find({ companyId }).populate('companyId').skip(skip).limit(limit),
        this.warehouseModel.countDocuments({ companyId }),
      ]);

      return paginateDataUtil(warehouses, total, pagination);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a warehouse by id
   * @param id - The warehouse id
   * @returns The found warehouse
   */
  async findOne(id: string): Promise<Warehouse> {
    try {
      const warehouse = await this.warehouseModel.findById(id).populate('companyId');

      if (!warehouse) {
        throw new HttpException('Warehouse not found', HttpStatus.NOT_FOUND);
      }

      return warehouse;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a warehouse
   * @param id - The warehouse id
   * @param updateWarehouseDto - The warehouse data
   * @returns The updated warehouse
   */
  async update(id: string, updateWarehouseDto: UpdateWarehouseDto): Promise<Warehouse> {
    try {
      const warehouse = await this.warehouseModel.findByIdAndUpdate(id, updateWarehouseDto, {
        new: true,
      });

      if (!warehouse) {
        throw new HttpException('Warehouse not found', HttpStatus.NOT_FOUND);
      }

      return warehouse;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove a warehouse
   * @param id - The warehouse id
   */
  async remove(id: string): Promise<void> {
    try {
      await this.warehouseModel.findByIdAndDelete(id);
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}
