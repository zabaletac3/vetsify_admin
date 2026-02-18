import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import CreateEnumParameterDto from '@shared/dtos/enums-parameter/create-enum-parameter.dto';
import UpdateEnumParameterValueDto from '@shared/dtos/enums-parameter/update-enum-parameter-value.dto';
import { UpdateEnumParameterDto } from '@shared/dtos/enums-parameter/update-enum-parameter.dto';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { EnumParameterAction } from '@shared/enum/enum-parameter.enum';
import { EnumParameter, EnumParameterDocument } from '@shared/schemas/enum-parameter.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { Model, Types } from 'mongoose';

@Injectable()
export class EnumParameterService {
  private readonly logger = new Logger(EnumParameterService.name);

  constructor(
    @InjectModel(EnumParameter.name)
    private enumParameterModel: Model<EnumParameterDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(createEnumParameterDto: CreateEnumParameterDto): Promise<EnumParameter> {
    try {
      const enumParameter = new this.enumParameterModel(createEnumParameterDto);

      await ValidateUniqueFields.validateUniqueFieldsCombinations(
        this.enumParameterModel,
        createEnumParameterDto,
      );

      if (enumParameter.values.length > 0) {
        enumParameter.values[0].isDefault = true;
      }

      const savedEnumParameter = await enumParameter.save();

      if (savedEnumParameter.isDefault) {
        this.eventEmitter.emit('default.enum.parameter.created', savedEnumParameter._id.toString());
      }

      return savedEnumParameter;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findAll(pagination: PaginationDto): Promise<PaginationResponseDto<EnumParameter>> {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [enumParameter, total] = await Promise.all([
        this.enumParameterModel.find().where({ deletedAt: null }).skip(skip).limit(limit).exec(),
        this.enumParameterModel.countDocuments({ deletedAt: null }),
      ]);

      return paginateDataUtil(enumParameter, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findOne(id: string): Promise<EnumParameter> {
    try {
      const enumParameter = await this.enumParameterModel.findById(id);

      if (!enumParameter) {
        throw new HttpException('Enum not found', HttpStatus.NOT_FOUND);
      }

      return enumParameter;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async update(id: string, updateEnumParameterDto: UpdateEnumParameterDto): Promise<EnumParameter> {
    try {
      await this.findOne(id);

      return await this.enumParameterModel.findByIdAndUpdate(id, updateEnumParameterDto, {
        new: true,
      });
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async updateEnumParameterItem(
    enumParameterId: string,
    updateEnumParameterValueDto: UpdateEnumParameterValueDto,
  ): Promise<EnumParameter> {
    try {
      const { companyId, valueId, value, action } = updateEnumParameterValueDto;

      const enumParameter = await this.enumParameterModel.findOne({
        _id: new Types.ObjectId(enumParameterId),
      });

      if (!enumParameter) {
        throw new HttpException('Enum not found', HttpStatus.NOT_FOUND);
      }

      if (companyId) {
        if (
          !enumParameter.companyId ||
          companyId.toString() !== enumParameter.companyId.toString()
        ) {
          throw new HttpException('The enum does not belong to this company', HttpStatus.FORBIDDEN);
        }
      }

      let valueItem;

      if (valueId && action !== EnumParameterAction.NEW_VALUE) {
        valueItem = enumParameter.values.find((item) => item._id.toString() === valueId.toString());
        if (!valueItem) {
          throw new HttpException('Value not found', HttpStatus.NOT_FOUND);
        }
      }

      const actionHandlers: Record<string, () => void> = {
        [EnumParameterAction.NEW_VALUE]: () => {
          enumParameter.values.push({
            value,
            isActive: true,
            isDefault: false,
            _id: new Types.ObjectId(),
          });
        },
        [EnumParameterAction.AGREGATE]: () => {
          if (valueItem) valueItem.isActive = true;
        },
        [EnumParameterAction.REMOVE]: () => {
          if (valueItem) valueItem.isActive = false;
        },
        [EnumParameterAction.UPDATE]: () => {
          if (valueItem) valueItem.value = value;
        },
        [EnumParameterAction.DEFAULT]: () => {
          enumParameter.values.forEach((item) => {
            if (item.isDefault) item.isDefault = false;
          });
          if (valueItem) valueItem.isDefault = true;
        },
      };

      const handler = actionHandlers[action];

      if (!handler) {
        throw new HttpException('Invalid action', HttpStatus.BAD_REQUEST);
      }
      handler();

      const updatedEnumParameter = await enumParameter.save();

      return updatedEnumParameter;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async getEnumParameterByCompanyId(
    companyId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<EnumParameter>> {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [enumParameter, total] = await Promise.all([
        this.enumParameterModel
          .find({
            companyId: new Types.ObjectId(companyId),
          })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.enumParameterModel.countDocuments({ companyId: new Types.ObjectId(companyId) }),
      ]);

      if (total === 0) {
        throw new HttpException('No enum parameters found', HttpStatus.NOT_FOUND);
      }

      return paginateDataUtil(enumParameter, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async getEnumParameterByEnumNameAndCompanyId(
    enumName: string,
    companyId: string,
  ): Promise<EnumParameter> {
    try {
      const enumParameter = await this.enumParameterModel.findOne({
        companyId: new Types.ObjectId(companyId),
        name: enumName,
      });

      if (!enumParameter) {
        throw new HttpException('Enum not found', HttpStatus.NOT_FOUND);
      }

      return enumParameter;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async initializeEnumsCompany(companyId: string) {
    try {
      const enumParameters = await this.enumParameterModel.find({
        isDefault: true,
      });

      const createPromises = enumParameters.map(async (enumParameter) => {
        const { name, description, values } = enumParameter;

        const newEnumParameter: CreateEnumParameterDto = {
          name,
          description,
          isDefault: false,
          companyId,
          values,
        };

        return this.create(newEnumParameter);
      });

      await Promise.all(createPromises);
    } catch (e) {
      this.logger.error(e);
      //throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
