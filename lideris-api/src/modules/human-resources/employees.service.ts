import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { Model, Types, UpdateQuery } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { CreateEmployeeDto } from '@shared/dtos/users/create-employee.dto';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { DepartmentDocument, Department } from '@shared/schemas/deparment.schema';
import { Area, AreaDocument } from '@shared/schemas/area.schema';
import { DocumentDocument, Document } from '@shared/schemas/document.schema';
import { hashPassword } from '@shared/utils/hash-password.util';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Position, PositionDocument } from '@shared/schemas/position.schema';
import { SearchDto } from '@shared/dtos/search.dto';
import { FilterUsersDto } from '@shared/dtos/users/filter-users.dto';
import {
  AddOrRemoveDocumentDto,
  HandlePositionDto,
  HandleProfileImagesDto,
  ProfileImageActionType,
  UpdateEmployeeDto,
} from '@shared/dtos/users/update-employee.dto';
import { HistoryType } from '@shared/enum/generic.enum';
import { SubPaginationEmployeeDto } from '@shared/dtos/users/sub-pagination-employee.dto';
import { EmployeeByIdResponseDto } from '@shared/dtos/users/employeeByIdResponse.dto';
import {
  EmployeeStatusAction,
  HandleEmployeeStatusDto,
} from '@shared/dtos/users/handle-employee-status';
import {
  StatusChangeHistory,
  StatusChangeHistoryDocument,
} from '@shared/schemas/status-change-history.schema';
import {
  PurchaseWorkflowHistory,
  PurchaseWorkflowHistoryDocument,
} from '@shared/schemas/purchase-work-flow-history.schema';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  projection = {
    loginHistory: 0,
    password: 0,
    permissions: 0,
  };

  populate = [
    {
      path: 'companySelected',
      model: Company.name,
      select: 'name _id',
      options: { lean: true },
    },
    {
      path: 'companies',
      model: Company.name,
      select: 'name _id',
      options: { lean: true },
    },
    {
      path: 'position',
      model: Position.name,
      select: 'name departmentId companyId _id',
      populate: {
        path: 'departmentId',
        model: Department.name,
        select: 'name _id',
        options: { lean: true },
      },
    },
    {
      path: 'departmentId',
      model: Department.name,
      select: 'name _id',
      options: { lean: true },
    },
    {
      path: 'areaId',
      model: Area.name,
      select: 'name _id',
      options: { lean: true },
    },
    {
      path: 'documents',
      model: Document.name,
      select: 'name description link size _id createdAt',
      options: { lean: true },
    },
    {
      path: 'history',
      model: PurchaseWorkflowHistory.name,
      select: '_id entityId entityType userId type status event createdAt',
      populate: [
        {
          path: 'userId',
          model: User.name,
          select: 'name lastName fullName email _id',
          options: { lean: true },
        },
      ],
      options: { lean: true },
    },
    {
      path: 'statusHistory',
      select:
        '_id action justification documents changedBy changedAt previousStatus newStatus historyType',
      populate: [
        {
          path: 'changedBy',
          model: User.name,
          select: 'name lastName fullName email _id',
          options: { lean: true },
        },
        {
          path: 'documents',
          model: Document.name,
          select: 'name description link size _id',
          options: { lean: true },
        },
      ],
    },
  ];

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Department.name) private readonly departmentModel: Model<DepartmentDocument>,
    @InjectModel(Area.name) private readonly areaModel: Model<AreaDocument>,
    @InjectModel(Document.name) private readonly documentModel: Model<DocumentDocument>,
    @InjectModel(PurchaseWorkflowHistory.name)
    private readonly purchaseWorkflowHistoryModel: Model<PurchaseWorkflowHistoryDocument>,
    @InjectModel(StatusChangeHistory.name)
    private readonly statusChangeHistoryModel: Model<StatusChangeHistoryDocument>,
    @InjectModel(Position.name) private readonly positionModel: Model<PositionDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async findAll(
    searchAndPaginationDto: SearchDto,
    abacFilters: AbacFilter,
    filterUsersDto?: FilterUsersDto,
  ): Promise<PaginationResponseDto<User>> {
    try {
      const { skip = 0, limit = 10, search } = searchAndPaginationDto;

      const filter: Record<string, any> = {
        deletedAt: null,
        ...abacFilters,
      };

      if (filter.companyId) {
        filter.companies = {
          $in: [new Types.ObjectId(filter.companyId)],
        };
        delete filter.companyId;
      }

      if (search) {
        const searchRegex = { $regex: search, $options: 'i' };

        filter.$or = [
          { name: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex },
          { userName: searchRegex },
          { phone: searchRegex },
          { secondaryPhone: searchRegex },
          { documentNumber: searchRegex },
          { documentType: searchRegex },
          { fullName: searchRegex },
          { serial: searchRegex },
        ];
      }

      const excludedKeys = ['skip', 'limit', 'search', 'page', 'sort', 'order'];

      // dynamic filter according to filterUsersDto
      if (filterUsersDto) {
        Object.entries(filterUsersDto as Record<string, any>).forEach(([key, value]) => {
          if (
            !excludedKeys.includes(key) &&
            value !== undefined &&
            value !== null &&
            value !== ''
          ) {
            filter[key] = value;
          }
        });
      }

      console.log('FILTER', filter);

      const [employees, total] = await Promise.all([
        this.userModel
          .find(filter, this.projection)
          .populate(this.populate)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        this.userModel.countDocuments(filter),
      ]);

      const paginatedEmployees = paginateDataUtil(employees, total, searchAndPaginationDto);

      return paginatedEmployees;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async createEmployee(createEmployeeDto: CreateEmployeeDto): Promise<User> {
    try {
      await this.validateRelatedEntities(createEmployeeDto);

      const customPassword = `${createEmployeeDto.name.toLowerCase()[0]}.${createEmployeeDto.lastName.toLowerCase()[0]}.${createEmployeeDto.documentNumber}`;

      this.logger.log('CUSTOM PASSWORD', customPassword);

      const hashedPassword = await hashPassword(customPassword);

      const employee = new this.userModel({
        ...createEmployeeDto,
        userName: `${createEmployeeDto.name.toLowerCase()}.${createEmployeeDto.lastName.toLowerCase()}`,
        password: hashedPassword,
        companies: [createEmployeeDto.company],
        companySelected: createEmployeeDto.company,
        departmentId: createEmployeeDto.department,
        areaId: createEmployeeDto.area,
      });

      await employee.save();

      this.eventEmitter.emit('employee.created', employee, customPassword);

      this.eventEmitter.emit('register.history', employee, customPassword);

      return employee;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async findEmployeeById(
    companyId: string,
    id: string,
    subPaginationDto: SubPaginationEmployeeDto,
  ): Promise<EmployeeByIdResponseDto> {
    try {
      const {
        historyLimit = 10,
        documentLimit = 10,
        statusHistoryLimit = 10,
        historySearch,
        documentSearch,
        statusHistorySearch,
      } = subPaginationDto;

      const filter: Record<string, any> = {
        deletedAt: null,
        companyId: new Types.ObjectId(companyId),
      };

      if (filter.companyId) {
        filter.companies = {
          $in: [new Types.ObjectId(filter.companyId)],
        };
        delete filter.companyId;
      }

      const populateWithPagination = this.getPopulateWithPagination(subPaginationDto);

      const employee = await this.userModel
        .findOne({ _id: id, ...filter }, this.projection)
        .populate(populateWithPagination)
        .lean();

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${id}`, HttpStatus.NOT_FOUND);
      }

      const [historyCount, documentsCount, statusHistoryCount] = await Promise.all([
        historySearch
          ? this.purchaseWorkflowHistoryModel.countDocuments({
              _id: { $in: employee.history },
              $or: [
                { event: { $regex: historySearch, $options: 'i' } },
                { type: { $regex: historySearch, $options: 'i' } },
                { status: { $regex: historySearch, $options: 'i' } },
                { entityType: { $regex: historySearch, $options: 'i' } },
                { 'userId.fullName': { $regex: historySearch, $options: 'i' } },
                { 'userId.name': { $regex: historySearch, $options: 'i' } },
                { 'userId.lastName': { $regex: historySearch, $options: 'i' } },
                { 'userId.email': { $regex: historySearch, $options: 'i' } },
              ],
            })
          : employee.history?.length || 0,

        documentSearch
          ? this.documentModel.countDocuments({
              _id: { $in: employee.documents },
              $or: [
                { name: { $regex: documentSearch, $options: 'i' } },
                { description: { $regex: documentSearch, $options: 'i' } },
                { justification: { $regex: documentSearch, $options: 'i' } },
                { link: { $regex: documentSearch, $options: 'i' } },
                { size: { $regex: documentSearch, $options: 'i' } },
              ],
            })
          : employee.documents?.length || 0,

        statusHistorySearch
          ? this.statusChangeHistoryModel.countDocuments({
              _id: { $in: employee.statusHistory },
              $or: [
                { action: { $regex: statusHistorySearch, $options: 'i' } },
                { justification: { $regex: statusHistorySearch, $options: 'i' } },
                { 'changedBy.fullName': { $regex: statusHistorySearch, $options: 'i' } },
                { 'changedBy.name': { $regex: statusHistorySearch, $options: 'i' } },
                { 'changedBy.lastName': { $regex: statusHistorySearch, $options: 'i' } },
                { 'changedBy.email': { $regex: statusHistorySearch, $options: 'i' } },
              ],
            })
          : employee.statusHistory?.length || 0,
      ]);

      return {
        ...employee,
        totalHistory: historyCount,
        totalHistoryPage: Math.ceil(historyCount / historyLimit),
        totalDocuments: documentsCount,
        totalDocumentsPage: Math.ceil(documentsCount / documentLimit),
        totalStatusHistory: statusHistoryCount,
        totalStatusHistoryPage: Math.ceil(statusHistoryCount / statusHistoryLimit),
      };
    } catch (error) {
      console.log('🔴 ERROR', error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async updateEmployee(
    companyId: string,
    id: string,
    updateEmployeeDto: UpdateEmployeeDto,
  ): Promise<User> {
    try {
      const {
        addOrRemoveDocuments,
        handleProfileImages: addOrRemoveProfileImages,
        handlePosition,
        ...simpleFields
      } = updateEmployeeDto;

      const updateOperation: UpdateQuery<UserDocument> = {};

      if (Object.keys(simpleFields).length > 0) {
        updateOperation.$set = simpleFields;
      }

      const findEmployee = async (employeeId: string) => {
        return await this.userModel
          .findById(new Types.ObjectId(employeeId), {
            _id: 1,
            departmentId: 1,
            areaId: 1,
            position: 1,
          })
          .lean();
      };

      if (addOrRemoveDocuments) {
        await this.handleDocumentOperation(id, addOrRemoveDocuments, updateOperation);
      }

      if (addOrRemoveProfileImages) {
        await this.handleProfileImageOperation(id, addOrRemoveProfileImages, updateOperation);
      }

      if (handlePosition) {
        await this.handlePositionOperation(companyId, id, handlePosition, updateOperation);
      }

      if (simpleFields.departmentId) {
        if (simpleFields.areaId) {
          throw new HttpException(
            `CANNOT_CHANGE_DEPARTMENT_AND_AREA_AT_THE_SAME_TIME`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const employee = await findEmployee(id);

        if (!employee) {
          throw new HttpException(`EMPLOYEE_NOT_FOUND: ${id}`, HttpStatus.NOT_FOUND);
        }

        if (employee.departmentId.toString() === simpleFields.departmentId) {
          throw new HttpException(
            `DEPARTMENT_ALREADY_ASSIGNED: ${simpleFields.departmentId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const department = await this.departmentModel
          .findById(simpleFields.departmentId, {
            _id: 1,
            companyId: 1,
          })
          .lean();

        if (!department) {
          throw new HttpException(
            `DEPARTMENT_NOT_FOUND: ${simpleFields.departmentId}`,
            HttpStatus.NOT_FOUND,
          );
        }

        if (department.companyId.toString() !== companyId) {
          throw new HttpException(
            `DEPARTMENT_DOES_NOT_BELONG_TO_COMPANY: ${simpleFields.departmentId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        updateOperation.$set = {
          ...updateOperation.$set,
          departmentId: department._id,
        };
      }

      if (simpleFields.areaId) {
        if (simpleFields.departmentId) {
          throw new HttpException(
            `CANNOT_CHANGE_DEPARTMENT_AND_AREA_AT_THE_SAME_TIME`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const employee = await findEmployee(id);

        if (!employee) {
          throw new HttpException(`EMPLOYEE_NOT_FOUND: ${id}`, HttpStatus.NOT_FOUND);
        }

        if (employee.areaId.toString() === simpleFields.areaId) {
          throw new HttpException(
            `AREA_ALREADY_ASSIGNED: ${simpleFields.areaId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        const area = await this.areaModel
          .findById(simpleFields.areaId, {
            _id: 1,
            companyId: 1,
            departmentId: 1,
          })
          .lean();

        if (!area) {
          throw new HttpException(`AREA_NOT_FOUND: ${simpleFields.areaId}`, HttpStatus.NOT_FOUND);
        }

        if (area.departmentId.toString() !== employee.departmentId.toString()) {
          throw new HttpException(
            `AREA_DOES_NOT_BELONG_TO_DEPARTMENT: ${simpleFields.areaId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        if (area.companyId.toString() !== companyId) {
          throw new HttpException(
            `AREA_DOES_NOT_BELONG_TO_COMPANY: ${simpleFields.areaId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        updateOperation.$set = {
          ...updateOperation.$set,
          areaId: area._id,
        };
      }

      const employee = await this.userModel.findOneAndUpdate(
        { _id: id, companies: { $in: [new Types.ObjectId(companyId)] } },
        updateOperation,
        { new: true },
      );

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${id}`, HttpStatus.NOT_FOUND);
      }

      const updatedFields = Object.keys(updateEmployeeDto).join(', ');
      const message = `EMPLOYEE_UPDATED_SUCCESSFULLY: ${updatedFields}`;

      this.eventEmitter.emit(
        'register.history',
        employee._id.toString(),
        HistoryType.EDITION,
        message,
      );

      return employee;
    } catch (error) {
      console.log('🔴 ERROR', error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async handleStatusEmployee(
    companyId: string,
    id: string,
    handleEmployeeStatusDto: HandleEmployeeStatusDto,
    userId?: string,
  ): Promise<User> {
    try {
      const employee = await this.userModel
        .findOne(
          { _id: id, companies: { $in: [new Types.ObjectId(companyId)] } },
          { _id: 1, isActive: 1 },
        )
        .lean();

      if (!employee) throw new HttpException(`EMPLOYEE_NOT_FOUND: ${id}`, HttpStatus.NOT_FOUND);

      const isActive = handleEmployeeStatusDto.action === EmployeeStatusAction.ACTIVATE;

      if (employee.isActive === isActive) {
        const actionText = isActive ? 'activated' : 'deactivated';

        throw new HttpException(
          `EMPLOYEE_ALREADY_${actionText.toUpperCase()}: ${id}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (handleEmployeeStatusDto.documents) {
        const documentsExists = await this.documentModel.exists({
          _id: {
            $in: handleEmployeeStatusDto.documents.map((document) => new Types.ObjectId(document)),
          },
        });

        if (!documentsExists) {
          throw new HttpException(
            `SUPPORT_DOCUMENT_NOT_FOUND: ${handleEmployeeStatusDto.documents.join(', ')}`,
            HttpStatus.NOT_FOUND,
          );
        }
      }

      const statusChangeRecord = await this.statusChangeHistoryModel.create({
        action: handleEmployeeStatusDto.action,
        justification: handleEmployeeStatusDto.justification,
        documents: handleEmployeeStatusDto.documents
          ? handleEmployeeStatusDto.documents.map((document) => new Types.ObjectId(document))
          : [],
        changedBy: new Types.ObjectId(userId),
        changedAt: new Date(),
        previousStatus: employee.isActive,
        newStatus: isActive,
        historyType: 'StatusChangeHistory',
      });

      const updatedEmployee = await this.userModel.findByIdAndUpdate(
        id,
        {
          $set: { isActive },
          $push: { statusHistory: statusChangeRecord._id },
        },
        { new: true },
      );

      return updatedEmployee;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async validateRelatedEntities(dto: CreateEmployeeDto): Promise<void> {
    const validations: Promise<void>[] = [];

    //Valid If DocumentNumber is already in use
    validations.push(
      (async () => {
        const documentNumberInUse = await this.userModel
          .exists({ documentNumber: dto.documentNumber })
          .lean();

        if (documentNumberInUse) {
          throw new HttpException(
            `DOCUMENT_NUMBER_ALREADY_EXISTS: ${dto.documentNumber}`,
            HttpStatus.CONFLICT,
          );
        }
      })(),
    );

    // Valid If the email is already in use
    validations.push(
      (async () => {
        const emailInUse = await this.userModel.exists({ email: dto.email }).lean();

        if (emailInUse) {
          throw new HttpException(`EMAIL_ALREADY_EXISTS: ${dto.email}`, HttpStatus.CONFLICT);
        }
      })(),
    );

    // Company validation
    validations.push(
      (async () => {
        const companyExist = await this.companyModel.exists({ _id: dto.company }).lean();

        if (!companyExist) {
          throw new HttpException(`COMPANY_NOT_FOUND: ${dto.company}`, HttpStatus.NOT_FOUND);
        }
      })(),
    );

    // Department validation
    validations.push(
      (async () => {
        const department = await this.departmentModel
          .findById(dto.department, {
            _id: 1,
            companyId: 1,
          })
          .lean();

        if (!department) {
          throw new HttpException(`DEPARTMENT_NOT_FOUND: ${dto.department}`, HttpStatus.NOT_FOUND);
        }

        if (department.companyId.toString() !== dto.company.toString()) {
          throw new HttpException(
            `DEPARTMENT_DOES_NOT_BELONG_TO_COMPANY: ${dto.department}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      })(),
    );

    // Area validation
    validations.push(
      (async () => {
        const area = await this.areaModel
          .findById(dto.area, {
            _id: 1,
            companyId: 1,
          })
          .lean();

        if (!area) {
          throw new HttpException(`AREA_NOT_FOUND: ${dto.area}`, HttpStatus.NOT_FOUND);
        }

        if (area.companyId.toString() !== dto.company.toString()) {
          throw new HttpException(
            `AREA_DOES_NOT_BELONG_TO_COMPANY: ${dto.area}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      })(),
    );

    // Documents validation
    if (dto.documents && dto.documents.length > 0) {
      validations.push(
        (async () => {
          const documents = await this.documentModel
            .find(
              { _id: { $in: dto.documents.map((document) => new Types.ObjectId(document)) } },
              {
                _id: 1,
              },
            )
            .lean();

          if (documents.length !== dto.documents.length) {
            throw new HttpException(
              `DOCUMENT_NOT_FOUND: ${dto.documents.find((document) => !documents.some((d) => d._id.toString() === document))}`,
              HttpStatus.NOT_FOUND,
            );
          }
        })(),
      );
    }

    await Promise.all(validations);
    this.logger.log('Related entities validation completed successfully');
  }

  private getPopulateWithPagination(subPaginationDto?: SubPaginationEmployeeDto) {
    if (!subPaginationDto) {
      return this.populate;
    }

    const {
      historyLimit = 10,
      historySkip = 0,
      statusHistoryLimit = 10,
      statusHistorySkip = 0,
      documentLimit = 10,
      documentSkip = 0,
      historySearch,
      documentSearch,
      statusHistorySearch,
    } = subPaginationDto;

    return this.populate.map((pop) => {
      if (pop.path === 'documents') {
        return {
          ...pop,
          perDocumentLimit: documentLimit,
          options: {
            skip: documentSkip,
            sort: { createdAt: -1 },
          },
          match: documentSearch
            ? {
                $or: [
                  { name: { $regex: documentSearch, $options: 'i' } },
                  { description: { $regex: documentSearch, $options: 'i' } },
                  { justification: { $regex: documentSearch, $options: 'i' } },
                  { link: { $regex: documentSearch, $options: 'i' } },
                  { size: { $regex: documentSearch, $options: 'i' } },
                ],
              }
            : {},
        };
      }
      if (pop.path === 'history') {
        return {
          ...pop,
          perDocumentLimit: historyLimit,
          options: {
            skip: historySkip,
            sort: { createdAt: -1 },
          },
          match: historySearch
            ? {
                $or: [
                  { event: { $regex: historySearch, $options: 'i' } },
                  { type: { $regex: historySearch, $options: 'i' } },
                  { status: { $regex: historySearch, $options: 'i' } },
                  { entityType: { $regex: historySearch, $options: 'i' } },
                  { 'userId.fullName': { $regex: historySearch, $options: 'i' } },
                  { 'userId.name': { $regex: historySearch, $options: 'i' } },
                  { 'userId.lastName': { $regex: historySearch, $options: 'i' } },
                  { 'userId.email': { $regex: historySearch, $options: 'i' } },
                ],
              }
            : {},
        };
      }
      if (pop.path === 'statusHistory') {
        return {
          ...pop,
          perDocumentLimit: statusHistoryLimit,
          options: {
            skip: statusHistorySkip,
            sort: { createdAt: -1 },
          },
          match: statusHistorySearch
            ? {
                $or: [
                  { action: { $regex: statusHistorySearch, $options: 'i' } },
                  { justification: { $regex: statusHistorySearch, $options: 'i' } },
                  { 'changedBy.fullName': { $regex: statusHistorySearch, $options: 'i' } },
                  { 'changedBy.name': { $regex: statusHistorySearch, $options: 'i' } },
                  { 'changedBy.lastName': { $regex: statusHistorySearch, $options: 'i' } },
                  { 'changedBy.email': { $regex: statusHistorySearch, $options: 'i' } },
                ],
              }
            : {},
        };
      }

      return pop;
    });
  }

  private async handleDocumentOperation(
    employeeId: string,
    documentOperations: AddOrRemoveDocumentDto[],
    updateOperation: UpdateQuery<UserDocument>,
  ): Promise<void> {
    const addOperations = documentOperations.filter((op) => op.action === AddOrRemoveQuery.ADD);
    const removeOperations = documentOperations.filter(
      (op) => op.action === AddOrRemoveQuery.REMOVE,
    );

    for (const documentOperation of removeOperations) {
      const { documentIds } = documentOperation;
      const documentObjectIds = documentIds.map((id) => new Types.ObjectId(id));

      const employee = await this.userModel.findById(employeeId, { documents: 1 }).lean();

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${employeeId}`, HttpStatus.NOT_FOUND);
      }

      if (
        !employee?.documents?.some((doc) =>
          documentObjectIds.some((id) => id.toString() === doc._id.toString()),
        )
      ) {
        throw new HttpException(
          `DOCUMENTS_NOT_FOUND_IN_EMPLOYEE: ${documentIds.join(', ')}`,
          HttpStatus.NOT_FOUND,
        );
      }

      await this.userModel.findByIdAndUpdate(employeeId, {
        $pull: { documents: { $in: documentObjectIds } },
      });
    }

    for (const documentOperation of addOperations) {
      const { documentIds } = documentOperation;
      const documentObjectIds = documentIds.map((id) => new Types.ObjectId(id));

      const documentExists = await this.documentModel
        .exists({ _id: { $in: documentObjectIds } })
        .lean();

      if (!documentExists) {
        throw new HttpException(
          `DOCUMENTS_NOT_FOUND: ${documentIds.join(', ')}`,
          HttpStatus.NOT_FOUND,
        );
      }

      updateOperation.$addToSet = {
        ...updateOperation.$addToSet,
        documents: { $each: documentObjectIds },
      };
    }
  }

  private async handleProfileImageOperation(
    employeeId: string,
    imageOperation: HandleProfileImagesDto,
    updateOperation: UpdateQuery<UserDocument>,
  ): Promise<void> {
    const { action, imageUrl, oldImageUrl } = imageOperation;

    if (action === ProfileImageActionType.ADD) {
      updateOperation.$addToSet = {
        ...updateOperation.$addToSet,
        profileImages: imageUrl,
      };
    }

    if (action === ProfileImageActionType.REMOVE) {
      const employee = await this.userModel.findById(employeeId, { profileImages: 1 }).lean();

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${employeeId}`, HttpStatus.NOT_FOUND);
      }

      if (!employee?.profileImages?.includes(imageUrl)) {
        throw new HttpException(
          `PROFILE_IMAGE_NOT_FOUND_IN_EMPLOYEE: ${imageUrl}`,
          HttpStatus.NOT_FOUND,
        );
      }

      updateOperation.$pull = {
        ...updateOperation.$pull,
        profileImages: imageUrl,
      };
    }

    if (action === ProfileImageActionType.REPLACE) {
      if (!oldImageUrl) {
        throw new HttpException(
          'OLD_IMAGE_URL_REQUIRED: oldImageUrl is required when action is "replace"',
          HttpStatus.BAD_REQUEST,
        );
      }

      const employee = await this.userModel.findById(employeeId, { profileImages: 1 }).lean();

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${employeeId}`, HttpStatus.NOT_FOUND);
      }

      if (!employee?.profileImages?.includes(oldImageUrl)) {
        throw new HttpException(
          `OLD_PROFILE_IMAGE_NOT_FOUND_IN_EMPLOYEE: ${oldImageUrl}`,
          HttpStatus.NOT_FOUND,
        );
      }

      const newProfileImages = employee.profileImages
        .filter((img) => img !== oldImageUrl)
        .concat(imageUrl);

      updateOperation.$set = {
        ...updateOperation.$set,
        profileImages: newProfileImages,
      };
    }
  }

  async handlePositionOperation(
    companyId: string,
    employeeId: string,
    positionOperation: HandlePositionDto,
    updateOperation: UpdateQuery<UserDocument>,
  ): Promise<void> {
    const { action, positionId, oldPositionId } = positionOperation;
    const findPosition = async (positionId: string) => {
      const position = await this.positionModel
        .findById(new Types.ObjectId(positionId), {
          _id: 1,
          companyId: 1,
          departmentId: 1,
          areaId: 1,
          hierarchicalLevelId: 1,
        })
        .lean();

      if (!position) {
        throw new HttpException(`POSITION_NOT_FOUND: ${positionId}`, HttpStatus.NOT_FOUND);
      }

      if (position.companyId.toString() !== companyId) {
        throw new HttpException(
          `POSITION_DOES_NOT_BELONG_TO_COMPANY: ${positionId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      return position;
    };

    const findEmployee = async (employeeId: string) => {
      return await this.userModel
        .findById(new Types.ObjectId(employeeId), { _id: 1, position: 1 })
        .lean();
    };

    if (action === ProfileImageActionType.ADD) {
      const position = await findPosition(positionId);

      updateOperation.$addToSet = {
        ...updateOperation.$addToSet,
        position: position._id,
      };

      this.eventEmitter.emit('user.position.assigned', {
        userId: employeeId,
        positionId: position._id.toString(),
        action: 'ADD',
      });
    }

    if (action === ProfileImageActionType.REMOVE) {
      const [position, employee] = await Promise.all([
        findPosition(positionId),
        findEmployee(employeeId),
      ]);

      if (!employee?.position?.some((pos) => pos._id.toString() === position._id.toString())) {
        throw new HttpException(
          `POSITION_NOT_FOUND_IN_EMPLOYEE: ${positionId}`,
          HttpStatus.NOT_FOUND,
        );
      }

      updateOperation.$pull = {
        ...updateOperation.$pull,
        position: positionId,
      };

      this.eventEmitter.emit('user.position.assigned', {
        userId: employeeId,
        positionId: positionId,
        action: 'REMOVE',
      });
    }

    if (action === ProfileImageActionType.REPLACE) {
      if (!oldPositionId) {
        throw new HttpException(
          'OLD_POSITION_ID_REQUIRED: oldPositionId is required when action is "replace"',
          HttpStatus.BAD_REQUEST,
        );
      }

      const [employee, position] = await Promise.all([
        findEmployee(employeeId),
        findPosition(positionId),
      ]);

      if (!employee) {
        throw new HttpException(`EMPLOYEE_NOT_FOUND: ${employeeId}`, HttpStatus.NOT_FOUND);
      }

      if (!employee?.position?.some((pos) => pos._id.toString() === oldPositionId)) {
        throw new HttpException(
          `OLD_POSITION_NOT_FOUND_IN_EMPLOYEE: ${oldPositionId}`,
          HttpStatus.NOT_FOUND,
        );
      }

      await this.userModel.findByIdAndUpdate(employeeId, {
        $pull: { position: oldPositionId },
      });

      updateOperation.$addToSet = {
        ...updateOperation.$addToSet,
        position: position._id,
      };

      this.eventEmitter.emit('user.position.assigned', {
        userId: employeeId,
        positionId: positionId,
        oldPositionId: oldPositionId,
        action: 'REPLACE',
      });
    }
  }
}
