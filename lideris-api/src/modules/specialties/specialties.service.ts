import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { CreateSpecialtyDto } from '@shared/dtos/specialty/create-specialty.dto';
import { UpdateSpecialtyDto } from '@shared/dtos/specialty/update-specialty.dto';
import { Specialty, SpecialtyDocument } from '@shared/schemas/specialty.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { Model, Types } from 'mongoose';

@Injectable()
export class SpecialtiesService {
  constructor(
    @InjectModel(Specialty.name)
    private specilityService: Model<SpecialtyDocument>,
  ) {}

  /**
   * Create a new specialty
   * @param createSpecialtyDto
   * @returns Specialty
   */
  async create(createSpecialtyDto: CreateSpecialtyDto): Promise<Specialty> {
    try {
      await ValidateUniqueFields.validateUniqueFieldsCombinations(
        this.specilityService,
        createSpecialtyDto,
      );

      const specialty = new this.specilityService(createSpecialtyDto);

      await specialty.save();

      return specialty;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all specialties
   * @param companyId
   * @param pagination
   * @returns Specialty[]
   */
  async findAll(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<Specialty>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const { skip = 0, limit = 10 } = pagination;
      const [specialties, total] = await Promise.all([
        this.specilityService
          .find()
          .where({ deletedAt: null, companyId: new Types.ObjectId(companyId) })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.specilityService.countDocuments({
          deletedAt: null,
          companyId: new Types.ObjectId(companyId),
        }),
      ]);

      return paginateDataUtil(specialties, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find specialty by ID
   * @param id
   * @returns Specialty
   */
  async findOne(id: string): Promise<Specialty> {
    try {
      const specialty = await this.specilityService.findById(id).where({ deletedAt: null }).exec();

      if (!specialty) {
        throw new HttpException('Specialty not found', HttpStatus.NOT_FOUND);
      }

      return specialty;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update specialty by ID
   * @param id
   * @param updateSpecialtyDto
   * @returns Specialty
   */
  async update(id: string, updateSpecialtyDto: UpdateSpecialtyDto): Promise<Specialty> {
    try {
      const specialty = await this.findOne(id);

      await ValidateUniqueFields.validateUniqueFieldsCombinations(this.specilityService, {
        ...updateSpecialtyDto,
        companyId: specialty.companyId,
      });

      return await this.specilityService.findByIdAndUpdate(id, updateSpecialtyDto, {
        new: true,
      });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove a specialty by ID
   * @param id
   * @returns void
   */
  async remove(id: string): Promise<void> {
    try {
      await this.findOne(id);

      await this.specilityService.findByIdAndUpdate(id, { deletedAt: new Date(), isActive: false });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
