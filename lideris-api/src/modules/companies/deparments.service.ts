import { HttpException, HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import { Model, Types } from 'mongoose';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import AddOrRemovePositionDepartmentDto from '@shared/dtos/companies/add-or-remove-position.dto';
import CreateDepartmentDto from '@shared/dtos/companies/create-deparment.dto';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Area } from '@shared/schemas/area.schema';

@Injectable()
export class DepartmentsService {
  private readonly logger = new Logger(DepartmentsService.name);

  constructor(
    @InjectModel(Department.name) private departmentModel: Model<DepartmentDocument>,
    @InjectModel(Position.name) private positionModel: Model<PositionDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
  ) {}

  /**
   * Create a new department
   * @param createDepartmentDto - The department data to create
   * @returns Promise containing the created department
   * @throws HttpException if creation fails
   */
  async createDepartment(createDepartmentDto: CreateDepartmentDto): Promise<DepartmentDocument> {
    try {
      const company = await this.companyModel.findById(createDepartmentDto.companyId);

      if (!company) {
        throw new NotFoundException(`Company with ID ${createDepartmentDto.companyId} not found`);
      }

      const department = new this.departmentModel({
        ...createDepartmentDto,
        companyId: company._id,
      });

      return department.save();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all departments
   * @param companyId - The company id to find
   * @param pagination - The pagination options
   * @returns Promise containing array of departments
   * @throws HttpException if query fails
   */
  async findAllDepartmentsByCompanyId(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<DepartmentDocument>> {
    try {
      // Haz un updateMany de los departamentos para que tengan un nombre con

      const { skip = 0, limit = 10 } = pagination;

      const [departments, total] = await Promise.all([
        this.departmentModel
          .find({ deletedAt: null, companyId })
          .populate('positions')
          .populate({
            path: 'areaIds',
            model: Area.name,
            select: 'name description',
          })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.departmentModel.countDocuments({ deletedAt: null, companyId }),
      ]);

      const paginatedDepartments = paginateDataUtil(departments, total, pagination);

      return paginatedDepartments;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a department by id
   * @param departmentId - The department id to find
   * @returns Promise containing the found department
   * @throws NotFoundException if department is not found
   * @throws HttpException if query fails
   */
  async findDepartmentById(departmentId: string): Promise<DepartmentDocument> {
    try {
      const department = await this.departmentModel
        .findById(departmentId)
        .populate('positions')
        .populate({
          path: 'areaIds',
          model: Area.name,
          select: 'name description',
        })
        .lean();

      if (!department) {
        throw new NotFoundException(`Department with ID ${departmentId} not found`);
      }

      return department;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a department
   * @param departmentId - The department id to update
   * @param updateDepartmentDto - The department data to update
   * @returns Promise containing the updated department
   * @throws NotFoundException if department is not found
   * @throws HttpException if update fails
   */
  async updateDepartment(
    departmentId: string,
    updateDepartmentDto: CreateDepartmentDto,
  ): Promise<DepartmentDocument> {
    try {
      const department = await this.departmentModel
        .findByIdAndUpdate(departmentId, updateDepartmentDto, { new: true })
        .populate('positions');

      if (!department) {
        throw new NotFoundException(`Department with ID ${departmentId} not found`);
      }

      return department;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft delete a department
   * @param departmentId - The department id to delete
   * @returns Promise containing the deleted department
   * @throws NotFoundException if department is not found
   * @throws HttpException if deletion fails
   */
  async deleteDepartment(departmentId: string): Promise<DepartmentDocument> {
    try {
      const department = await this.departmentModel
        .findByIdAndUpdate(departmentId, { deletedAt: new Date(), isActive: false }, { new: true })
        .populate('positions');

      if (!department) {
        throw new NotFoundException(`Department with ID ${departmentId} not found`);
      }

      return department;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Add or remove a position from a department
   * @param addOrRemovePositionDto - DTO containing operation type and IDs
   * @returns Promise containing the updated department
   * @throws NotFoundException if department or position is not found
   * @throws HttpException if operation fails
   */
  async addOrRemovePosition(
    addOrRemovePositionDto: AddOrRemovePositionDepartmentDto,
  ): Promise<DepartmentDocument> {
    try {
      const { departmentId, positionId, typeQuery } = addOrRemovePositionDto;

      // Verify department exists
      const department = await this.departmentModel.findById(departmentId);

      if (!department) {
        throw new NotFoundException(`Department with ID ${departmentId} not found`);
      }

      // Verify position exists
      const position = await this.positionModel.findById(positionId);

      if (!position) {
        throw new NotFoundException(`Position with ID ${positionId} not found`);
      }

      let updateOperation;

      if (typeQuery === AddOrRemoveQuery.ADD) {
        updateOperation = { $addToSet: { positions: new Types.ObjectId(positionId) } };
      } else {
        updateOperation = { $pull: { positions: new Types.ObjectId(positionId) } };
      }

      const updatedDepartment = await this.departmentModel
        .findByIdAndUpdate(departmentId, updateOperation, { new: true })
        .populate('positions');

      if (!updatedDepartment) {
        throw new NotFoundException(`Department with ID ${departmentId} not found`);
      }

      return updatedDepartment;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(
        error.message,
        error instanceof NotFoundException ? HttpStatus.NOT_FOUND : HttpStatus.BAD_REQUEST,
      );
    }
  }
}
