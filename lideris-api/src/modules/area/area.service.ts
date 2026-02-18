import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateAreaDto, UpdateAreaDto } from '@shared/dtos/area/area.dto';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { SearchDto } from '@shared/dtos/search.dto';
import { Area } from '@shared/schemas/area.schema';
import { Company } from '@shared/schemas/company.schema';
import { Department } from '@shared/schemas/deparment.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { FilterQuery, Model, Types } from 'mongoose';

@Injectable()
export class AreaService {
  constructor(
    @InjectModel(Area.name)
    private areaModel: Model<Area>,
    @InjectModel(Department.name)
    private departmentModel: Model<Department>,
    @InjectModel(Company.name)
    private companyModel: Model<Company>,
  ) {}

  /**
   * Populate options for the area model
   */
  private populateOptions = [
    {
      path: 'companyId',
      model: Company.name,
      select: 'name',
    },
    {
      path: 'departmentId',
      model: Department.name,
      select: 'name description',
    },
  ];

  /**
   * Create a new area
   * @param createAreaDto - The create area dto
   * @returns Promise containing the created area
   * @throws HttpException if query fails
   */
  async create(createAreaDto: CreateAreaDto): Promise<Area> {
    try {
      const [company, department] = await Promise.all([
        this.companyModel.exists({ _id: createAreaDto.companyId }).lean(),
        this.departmentModel
          .findById({ _id: createAreaDto.departmentId })
          .select('companyId')
          .lean(),
      ]);

      if (department.companyId.toString() !== company._id.toString()) {
        throw new HttpException('Department not associated with company', HttpStatus.BAD_REQUEST);
      }

      if (!company) {
        throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
      }

      if (!department) {
        throw new HttpException('Department not found', HttpStatus.NOT_FOUND);
      }

      const area = new this.areaModel(createAreaDto);

      const [savedArea, _] = await Promise.all([
        area.save(),
        this.departmentModel.findByIdAndUpdate(
          { _id: createAreaDto.departmentId },
          { $push: { areaIds: area._id } },
        ),
      ]);

      return savedArea;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all areas
   * @param companyId - The company id
   * @param searchDto - The search dto
   * @returns Promise containing the areas
   * @throws HttpException if query fails
   */
  async findAll(
    companyId: string,
    searchDto: SearchDto,
    departmentId?: string,
  ): Promise<PaginationResponseDto<Area>> {
    try {
      if (!companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }

      const company = await this.companyModel.exists({ _id: companyId }).lean();

      if (!company) {
        throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
      }

      const { skip = 0, limit = 10, search } = searchDto;

      const query: FilterQuery<Area> = {
        companyId: new Types.ObjectId(companyId),
        deletedAt: null,
      };

      if (departmentId) {
        const department = await this.departmentModel.exists({ _id: departmentId, companyId });

        if (!department) {
          throw new HttpException('Department not found', HttpStatus.NOT_FOUND);
        }

        query.departmentId = new Types.ObjectId(departmentId);
      }

      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      const [areas, total] = await Promise.all([
        this.areaModel
          .find(query)
          .populate(this.populateOptions)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        this.areaModel.countDocuments(query),
      ]);

      return paginateDataUtil(areas, total, searchDto);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find an area by id
   * @param id - The area id
   * @returns Promise containing the area
   * @throws HttpException if query fails
   */
  async findOne(id: string): Promise<Area> {
    try {
      const area = await this.areaModel
        .findById(id)
        .where({ deletedAt: null })
        .populate(this.populateOptions);

      if (!area) {
        throw new HttpException('Area not found', HttpStatus.NOT_FOUND);
      }

      return area;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update an area by id
   * @param id - The area id
   * @param updateAreaDto - The update area dto
   * @returns Promise containing the updated area
   * @throws HttpException if query fails
   */
  async update(id: string, updateAreaDto: UpdateAreaDto): Promise<Area> {
    try {
      const area = await this.areaModel.findByIdAndUpdate(id, updateAreaDto, { new: true });

      if (!area) {
        throw new HttpException('Area not found', HttpStatus.NOT_FOUND);
      }

      return area;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove an area by id
   * @param id - The area id
   * @returns Promise containing the removed area
   * @throws HttpException if query fails
   */
  async remove(id: string): Promise<void | string> {
    try {
      const area = await this.areaModel.findOneAndUpdate(
        { _id: id, deletedAt: null },
        { deletedAt: new Date() },
      );

      if (!area) {
        throw new HttpException('Area not found', HttpStatus.NOT_FOUND);
      }

      await this.departmentModel.findByIdAndUpdate(area.departmentId, {
        $pull: { areaIds: id },
      });

      return 'Area deleted successfully';
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
