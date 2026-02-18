import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSupplierDto } from '@shared/dtos/suppliers/create-supplier-dto';
import {
  UpdateSuppliersDto,
  UpdateContactInformationDto,
  UpdateBankInformationDto,
} from '@shared/dtos/suppliers/update-supplier.dto';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types, UpdateQuery } from 'mongoose';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import PaginationSupplierDto from '@shared/dtos/suppliers/pagination-supplier-dto';
import { SupplierStatus } from '@shared/enum/supplier.enum';
import { DeleteAuditLogDto } from '@shared/dtos/suppliers/delete-audit-log-supplier-dto';
import { DeleteSupplierDocumentDto } from '@shared/dtos/suppliers/delete-document-dto';
import { UpdateAuditLogDto } from '@shared/dtos/suppliers/update-audit-log-supplier-dto';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import { UpdateSupplierDocumentDto } from '@shared/dtos/suppliers/update-document-supplier-dto';
import { CreateSupplierDocumentDto } from '@shared/dtos/suppliers/create-document-supplier-dto';
import { TypeQuery } from '@shared/enum/generic.enum';
import { CreateAuditLogDto } from '@shared/dtos/suppliers/create-audit-log-dto';
import { Role, RoleDocument } from '@shared/schemas/role.schema';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { DateTime } from 'luxon';
import ChangeSupplierCategoryDto from '@shared/dtos/suppliers/change-supplier-category.dto';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { OpenAPIProvider, RUTExtraction } from '@shared/providers/open-api.provider';
import { HttpService } from '@nestjs/axios';
import { SupplierByNitResponseDto } from '@shared/dtos/suppliers/supplier-by-nit-response.dto';

@Injectable()
export class SuppliersService {
  private readonly logger = new Logger(SuppliersService.name);

  constructor(
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectModel(Role.name)
    private readonly roleModel: Model<RoleDocument>,
    private readonly openAPIProvider: OpenAPIProvider,
    private readonly httpService: HttpService,
  ) {}

  async createSupplier(createSupplierDto: CreateSupplierDto): Promise<Supplier> {
    try {
      await ValidateUniqueFields.validateUniqueFields(this.supplierModel, createSupplierDto);

      const emailValues = createSupplierDto.contactInformation.map((c) =>
        c.email.toLowerCase().trim(),
      );

      // Validate bank account numbers if bankInformation exists
      const bankAccountNumbers = createSupplierDto.bankInformation?.map((b) => b.bankNumber) || [];

      // 1. Check for duplicates within the bankInformation array itself
      const duplicatedBankAccounts = bankAccountNumbers.filter(
        (accountNumber, index) => bankAccountNumbers.indexOf(accountNumber) !== index,
      );

      if (duplicatedBankAccounts.length > 0) {
        throw new HttpException(
          `DUPLICATE_BANK_ACCOUNTS_ON_REQUEST: ${[...new Set(duplicatedBankAccounts)].join(', ')}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // 2. new VALIDATION: Check if bankNumber exists in bankInformation array
      if (
        createSupplierDto.bankNumber &&
        bankAccountNumbers.includes(createSupplierDto.bankNumber)
      ) {
        throw new HttpException(
          `BANK_NUMBER_ALREADY_EXISTS_IN_BANK_INFORMATION: ${createSupplierDto.bankNumber}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const duplicatedEmails = emailValues.filter(
        (email, index) => emailValues.indexOf(email) !== index,
      );

      if (duplicatedEmails.length > 0) {
        throw new HttpException(
          `DUPLICATE_EMAILS_ON_REQUEST: ${[...new Set(duplicatedEmails)].join(', ')}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const existingSupplier = await this.supplierModel
        .find({
          $or: [
            { 'contactInformation.email': { $in: emailValues } },
            // Check if any of the new bank accounts already exist in ANY supplier
            ...(bankAccountNumbers.length > 0
              ? [{ 'bankInformation.accountNumber': { $in: bankAccountNumbers } }]
              : []),
          ],
          deletedAt: null,
        })
        .collation({ locale: 'en', strength: 2 })
        .exec();

      if (existingSupplier.length > 0) {
        const existingEmails = existingSupplier
          .flatMap((s) => s.contactInformation.map((e) => e.email))
          .filter((email) => emailValues.includes(email));

        const uniqueExistingEmails = [...new Set(existingEmails)];

        const existingBankAccounts = existingSupplier
          .flatMap((s) => s.bankInformation.map((b) => b.bankNumber))
          .filter((accountNumber) => bankAccountNumbers.includes(accountNumber));

        const uniqueExistingBankAccounts = [...new Set(existingBankAccounts)];

        if (uniqueExistingBankAccounts.length > 0) {
          throw new HttpException(
            `DUPLICATE_BANK_ACCOUNTS_ALREADY_EXISTS: ${uniqueExistingBankAccounts.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        if (uniqueExistingEmails.length > 0) {
          throw new HttpException(
            `DUPLICATE_EMAILS_ALREADY_EXISTS: ${uniqueExistingEmails.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      const processedDto = {
        ...createSupplierDto,
        contactInformation: createSupplierDto.contactInformation.map((contact, index) => ({
          ...contact,
          email: contact.email.toLowerCase().trim(),
          isPrimary: index === 0,
        })),
      };

      const supplier = new this.supplierModel(processedDto);

      await supplier.save();

      return supplier;
    } catch (error) {
      this.logger.error('Create Supplier Error:', error);

      if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map((e: any) => e.message);

        throw new HttpException(messages.join('. '), HttpStatus.BAD_REQUEST);
      }

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async createAuditLog(
    supplierId: string,
    createAuditLogDto: CreateAuditLogDto,
  ): Promise<Supplier> {
    try {
      const typeQueryAction: Record<TypeQuery, any> = {
        [TypeQuery.addItems]: {
          $addToSet: {
            auditLogs: createAuditLogDto,
          },
        },
        [TypeQuery.deleteItems]: {
          $pull: {},
        },
      };

      const supplier = await this.supplierModel.findById(supplierId);

      if (!supplier) {
        throw new HttpException('SUPPLIER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const result = await this.supplierModel.findByIdAndUpdate(
        {
          _id: supplierId,
        },
        typeQueryAction[TypeQuery.addItems],
        { new: true },
      );

      return result;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async createDocument(
    supplierId: string,
    createSupplierDocumentDto: CreateSupplierDocumentDto,
  ): Promise<Supplier> {
    try {
      const typeQueryAction: Record<TypeQuery, any> = {
        [TypeQuery.addItems]: {
          $addToSet: {
            documents: createSupplierDocumentDto,
          },
        },
        [TypeQuery.deleteItems]: {
          $pull: {},
        },
      };

      const supplier = await this.supplierModel.findById(supplierId);

      if (!supplier) {
        throw new HttpException('SUPPLIER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const result = await this.supplierModel.findByIdAndUpdate(
        {
          _id: supplierId,
        },
        typeQueryAction[TypeQuery.addItems],
        { new: true },
      );

      return result;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async findAllSuppliers(
    companyId: string,
    query: PaginationSupplierDto,
  ): Promise<{
    result: PaginationResponseDto<Supplier>;
    total: number;
    totalActive: number;
  }> {
    try {
      const { search, skip = 0, limit = 10 } = query;

      const filters: FilterQuery<Supplier> = {
        companyId: new Types.ObjectId(companyId),
        deletedAt: null,
      };

      if (search) {
        const regex = new RegExp(search.trim(), 'i');

        const stringFields = [
          'serial',
          'name',
          'typeIdentification',
          'city',
          'contactPerson',
          'contactPhone',
          'address',
          'email',
          'website',
          'bankAccount',
          'bankNumber',
          'bankAccountType',
          'contractId',
          'state',
          'typePayment',
          'paymentQuota',
          'typeSupplier',
          'identificationNumber',
          'certificateBank',
          'certificateRUT',
        ];

        filters['$or'] = stringFields.map((field) => ({
          [field]: { $regex: regex },
        }));
      }

      const [suppliers, totalFilter, total, totalActive] = await Promise.all([
        this.supplierModel
          .find(filters)
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 })
          .populate({
            path: 'category',
            select: 'name type status',
            ...(query.categoyNames?.length
              ? {
                  match: {
                    name: { $in: query.categoyNames },
                  },
                }
              : {}),
          })
          .populate({
            path: 'auditLogs',
            populate: {
              path: 'userId',
              model: 'User',
              select: '_id fullName email',
            },
          })
          .populate('documents')
          .lean(),

        this.supplierModel.countDocuments(filters),
        this.supplierModel.countDocuments({
          companyId: new Types.ObjectId(companyId),
          deletedAt: null,
        }),
        this.supplierModel.countDocuments({
          companyId: new Types.ObjectId(companyId),
          deletedAt: null,
          state: SupplierStatus.ACTIVE,
        }),
      ]);

      const filteredSuppliers = query.categoyNames?.length
        ? suppliers.filter((s) => Array.isArray(s.category) && s.category.length > 0)
        : suppliers;

      return {
        result: paginateDataUtil(filteredSuppliers, totalFilter, { skip, limit }),
        total,
        totalActive,
      };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message || 'Error fetching suppliers', HttpStatus.BAD_REQUEST);
    }
  }

  async findSupplierById(supplierId: string): Promise<SupplierDocument | null> {
    try {
      const supplier = await this.supplierModel
        .findOne({
          _id: supplierId,
          deletedAt: null,
        })
        .populate({
          path: 'category',
          select: 'name type status',
        })
        .populate({
          path: 'auditLogs',
          populate: {
            path: 'userId',
            model: 'User',
            select: '_id fullName',
          },
        })
        .populate('documents');

      if (!supplier) {
        throw new HttpException('Supplier not found', HttpStatus.NOT_FOUND);
      }

      return supplier;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async findAllSuppliersActive(): Promise<{ total: number; items: SupplierDocument[] }> {
    try {
      const query = { deletedAt: null };

      const [items, total] = await Promise.all([
        this.supplierModel.find(query).populate('auditLogs').populate('documents'),
        this.supplierModel.countDocuments(query),
      ]);

      return { total, items };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async setSupplierApproval(
    id: string,
    newState: SupplierStatus,
    req: AuthenticatedRequest,
  ): Promise<Supplier> {
    try {
      const roleId = req.user?.role || req.user?.role;

      const role = await this.roleModel.findById(roleId);

      if (!role || role.name !== 'authorized') {
        throw new ForbiddenException(
          'Only users with the authorized role can approve or reject suppliers',
        );
      }

      const supplier = await this.supplierModel.findById(id);

      if (!supplier) {
        throw new NotFoundException('Supplier not found');
      }

      const currentState = supplier.state;

      const validTransitions: Record<SupplierStatus, SupplierStatus[]> = {
        [SupplierStatus.IN_REVIEW]: [
          SupplierStatus.ACTIVE,
          SupplierStatus.SUSPENDED,
          SupplierStatus.ELIMINATED,
        ],
        [SupplierStatus.ACTIVE]: [
          SupplierStatus.IN_REVIEW,
          SupplierStatus.SUSPENDED,
          SupplierStatus.ELIMINATED,
        ],
        [SupplierStatus.SUSPENDED]: [
          SupplierStatus.IN_REVIEW,
          SupplierStatus.ACTIVE,
          SupplierStatus.ELIMINATED,
        ],
        [SupplierStatus.ELIMINATED]: [
          SupplierStatus.IN_REVIEW,
          SupplierStatus.ACTIVE,
          SupplierStatus.SUSPENDED,
        ],
      };

      const allowedStates = validTransitions[currentState] || [];

      if (!allowedStates.includes(newState)) {
        throw new BadRequestException(
          `Cannot change supplier state from ${currentState} to ${newState}`,
        );
      }

      const updatedSupplier = await this.supplierModel.findByIdAndUpdate(
        id,
        { state: newState },
        { new: true, runValidators: true },
      );

      return updatedSupplier;
    } catch (error) {
      this.logger.error(error);
      throw error;
    }
  }

  async getInformationSupplierByRut(rutUrl: string): Promise<RUTExtraction> {
    try {
      if (!rutUrl) {
        throw new BadRequestException('Rut URL is required');
      }

      const information = await this.openAPIProvider.extractRUTInformation(rutUrl);

      return information;
    } catch (error) {
      console.log('error', error);
      this.logger.error(error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async extracInformationByNit(nit: string): Promise<SupplierByNitResponseDto> {
    try {
      if (!nit) {
        throw new BadRequestException('Nit is required');
      }

      const response = await this.httpService.axiosRef.get(
        `https://www.datos.gov.co/resource/c82u-588k.json?$select=*&nit=${nit}`,
      );

      const data = response.data;

      return data;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  async assignCategoryToSupplier(
    id: string,
    changeSupplierCategoryDto: ChangeSupplierCategoryDto,
  ): Promise<Supplier> {
    try {
      const supplier = await this.supplierModel.findById(id);

      if (!supplier) {
        throw new NotFoundException('Supplier not found');
      }

      const typeQueryAction: Record<TypeQuery, any> = {
        [TypeQuery.addItems]: {
          $addToSet: {
            category: new Types.ObjectId(changeSupplierCategoryDto.categoryId.toString()),
          },
        },
        [TypeQuery.deleteItems]: {
          $pull: {
            category: new Types.ObjectId(changeSupplierCategoryDto.categoryId.toString()),
          },
        },
      };

      const updatedSupplier = await this.supplierModel.findByIdAndUpdate(
        id,
        typeQueryAction[changeSupplierCategoryDto?.type],
        { new: true },
      );

      return updatedSupplier;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async findPurchaseOrdersBySupplier(
    supplierId: string,
    query: {
      page?: number;
      limit?: number;
      status?: PurchaseOrderStatus;
      search?: string;
    },
  ): Promise<any> {
    try {
      const { page = 1, limit = 10, status, search } = query;
      const skip = (page - 1) * limit;

      const filters: any = {
        selectedSupplierId: new Types.ObjectId(supplierId),
      };

      if (status) {
        filters.status = status;
      }

      if (search) {
        filters.$or = [
          { orderNumber: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      const [orders, total] = await Promise.all([
        this.purchaseOrderModel
          .find(filters)
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 })
          .lean(),
        this.purchaseOrderModel.countDocuments(filters),
      ]);

      return {
        data: orders,
        total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      };
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async purchaseOrderBySupplier(
    supplierId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<PurchaseOrder>> {
    try {
      const { skip = 0, limit = 10 } = pagination;

      await this.findSupplierById(supplierId);

      const [purchaseOrders, total] = await Promise.all([
        this.purchaseOrderModel
          .find({
            selectedSupplierId: supplierId,
          })
          .skip(skip)
          .limit(limit)
          .populate({
            path: 'selectedSupplierId',
            model: 'Supplier',
          })
          .sort({ createdAt: -1 })
          .lean(),
        this.purchaseOrderModel.countDocuments({
          selectedSupplierId: supplierId,
        }),
      ]);

      return paginateDataUtil(purchaseOrders, total, pagination);
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async update(supplierId: string, updateSupplierDto: UpdateSuppliersDto): Promise<Supplier> {
    try {
      const updateQuery: UpdateQuery<Supplier> = { ...updateSupplierDto };

      const operationsMap = {
        notesToAdd: { $addToSet: { notes: { $each: updateSupplierDto.auditLogsToAdd } } },
        notesToRemove: { $pull: { notes: { $in: updateSupplierDto.auditLogsToRemove } } },
        documentsToAdd: { $addToSet: { documents: { $each: updateSupplierDto.documentsToAdd } } },
        documentsToRemove: { $pull: { documents: { $in: updateSupplierDto.documentsToRemove } } },
      };

      Object.entries(operationsMap).forEach(([key, operation]) => {
        if (updateSupplierDto?.[key]) {
          Object.assign(updateQuery, operation);
        }
      });

      if (updateSupplierDto.addOrRemoveContactInformation) {
        if (updateSupplierDto.addOrRemoveContactInformation.action === AddOrRemoveQuery.ADD) {
          await this.validIfEmailExists(
            updateSupplierDto.addOrRemoveContactInformation.contactInformation.map(
              (email) => email.email,
            ),
          );

          updateQuery.$addToSet = {
            contactInformation: {
              $each: updateSupplierDto.addOrRemoveContactInformation.contactInformation,
            },
          };
        }
        if (updateSupplierDto.addOrRemoveContactInformation.action === AddOrRemoveQuery.REMOVE) {
          const supplier = await this.supplierModel.findById(supplierId, {
            _id: 1,
            contactInformation: 1,
          });

          for (const email of updateSupplierDto.addOrRemoveContactInformation.contactInformation) {
            if (!supplier.contactInformation.some((e) => e.email === email.email)) {
              throw new HttpException('EMAIL_NOT_FOUND', HttpStatus.BAD_REQUEST);
            }
          }

          updateQuery.$pull = {
            contactInformation: {
              email: {
                $in: updateSupplierDto.addOrRemoveContactInformation.contactInformation.map(
                  (c) => c.email,
                ),
              },
            },
          };
        }
      }

      if (updateSupplierDto.updateContactInformation) {
        await this.updateContactInformation(supplierId, updateSupplierDto.updateContactInformation);
      }

      if (updateSupplierDto.addOrRemoveBankInformation) {
        if (updateSupplierDto.addOrRemoveBankInformation.action === AddOrRemoveQuery.ADD) {
          updateQuery.$addToSet = {
            ...updateQuery.$addToSet,
            bankInformation: {
              $each: updateSupplierDto.addOrRemoveBankInformation.bankInformation,
            },
          };
        } else if (
          updateSupplierDto.addOrRemoveBankInformation.action === AddOrRemoveQuery.REMOVE
        ) {
          const supplier = await this.supplierModel.findById(supplierId, {
            _id: 1,
            bankInformation: 1,
          });

          for (const bank of updateSupplierDto.addOrRemoveBankInformation.bankInformation) {
            if (!supplier.bankInformation.some((b) => b.bankNumber === bank.bankNumber)) {
              throw new HttpException('BANK_ACCOUNT_NOT_FOUND', HttpStatus.BAD_REQUEST);
            }
          }

          updateQuery.$pull = {
            ...updateQuery.$pull,
            bankInformation: {
              bankNumber: {
                $in: updateSupplierDto.addOrRemoveBankInformation.bankInformation.map(
                  (b) => b.bankNumber,
                ),
              },
            },
          };
        }
      }

      if (updateSupplierDto.updateBankInformation) {
        await this.updateBankInformation(supplierId, updateSupplierDto.updateBankInformation);
      }

      console.log('updateQuery', updateQuery);

      const updatedSupplier = await this.supplierModel.findByIdAndUpdate(
        { _id: supplierId },
        updateQuery,
        {
          new: true,
        },
      );

      if (!updatedSupplier) {
        throw new HttpException("DON'T UPDATE SUPPLIER", HttpStatus.BAD_REQUEST);
      }

      return updatedSupplier;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async updateAuditLog(
    updateAuditLogDto: UpdateAuditLogDto,
    user: IUserDataJWT,
  ): Promise<Supplier> {
    try {
      const result = await this.supplierModel.findOneAndUpdate(
        {
          _id: updateAuditLogDto?.supplierId,
          'auditLogs._id': new Types.ObjectId(updateAuditLogDto?.auditLogId),
          'auditLogs.userId': new Types.ObjectId(user.id),
        },
        {
          'auditLogs.$.note': updateAuditLogDto?.note,
        },
        { new: true },
      );

      if (!result) {
        throw new HttpException('SUPPLIER AUDIT LOG NOT FOUND', HttpStatus.NOT_FOUND);
      }

      return result;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async updateDocument(
    updateSupplierDocumentDto: UpdateSupplierDocumentDto,
    user: IUserDataJWT,
  ): Promise<Supplier> {
    try {
      const result = await this.supplierModel.findOneAndUpdate(
        {
          _id: updateSupplierDocumentDto?.supplierId,
          'documents._id': new Types.ObjectId(updateSupplierDocumentDto?.documentId),
          'documents.userId': new Types.ObjectId(user.id),
        },
        {
          'documents.$.document': updateSupplierDocumentDto?.document,
          'documents.$.name': updateSupplierDocumentDto?.name,
          'documents.$.description': updateSupplierDocumentDto?.description,
        },
        { new: true },
      );

      if (!result) {
        throw new HttpException('SUPPLIER AUDIT LOG NOT FOUND', HttpStatus.NOT_FOUND);
      }

      return result;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  async deleteAuditLog(
    supplierId: string,
    deleteAuditLogDto: DeleteAuditLogDto,
    user: IUserDataJWT,
  ): Promise<Supplier> {
    try {
      const result = await this.supplierModel.findOneAndUpdate(
        {
          _id: supplierId,
          'auditLogs._id': new Types.ObjectId(deleteAuditLogDto?.auditLogId),
          'auditLogs.userId': new Types.ObjectId(user.id),
        },
        {
          $pull: {
            auditLogs: {
              _id: new Types.ObjectId(deleteAuditLogDto?.auditLogId),
              userId: new Types.ObjectId(user.id),
            },
          },
        },
        { new: true },
      );

      if (!result) {
        throw new HttpException('SUPPLIER AUDIT LOG NOT FOUND', HttpStatus.NOT_FOUND);
      }

      return result;
    } catch (e) {
      throw new HttpException(e.message || 'BAD REQUEST', HttpStatus.BAD_REQUEST);
    }
  }

  async deleteDocument(
    deleteSupplierDocumentDto: DeleteSupplierDocumentDto,
    user: IUserDataJWT,
  ): Promise<Supplier> {
    try {
      const result = await this.supplierModel.updateOne(
        {
          _id: deleteSupplierDocumentDto?.supplierId,
          'documents._id': new Types.ObjectId(deleteSupplierDocumentDto?.documentId),
          'documents.userId': new Types.ObjectId(user.id),
        },
        {
          $pull: {
            documents: {
              _id: new Types.ObjectId(deleteSupplierDocumentDto?.documentId),
              userId: new Types.ObjectId(user.id),
            },
          },
        },
        { new: true } as any,
      );

      if (result.modifiedCount === 0) {
        throw new HttpException('SUPPLIER AUDIT LOG NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const updatedSupplier = await this.supplierModel.findById(
        deleteSupplierDocumentDto?.supplierId,
      );

      return updatedSupplier;
    } catch (e) {
      throw new HttpException(e.message || 'BAD REQUEST', HttpStatus.BAD_REQUEST);
    }
  }

  async deleteSupplier(supplierId: string): Promise<SupplierDocument | null> {
    try {
      const objectId = new Types.ObjectId(supplierId);

      const hasActiveOrders = await this.purchaseOrderModel.exists({
        selectedSupplierId: objectId,
        status: {
          $in: [
            PurchaseOrderStatus.new,
            PurchaseOrderStatus.onReview,
            PurchaseOrderStatus.delayed,
            PurchaseOrderStatus.received,
            PurchaseOrderStatus.delivered,
            PurchaseOrderStatus.approved,
            PurchaseOrderStatus.readyForApproval,
          ],
        },
      });

      if (hasActiveOrders) {
        throw new HttpException(
          'The supplier cannot be deleted because it has active purchase orders.',
          HttpStatus.CONFLICT,
        );
      }

      const deletedSupplier = await this.supplierModel.findOneAndUpdate(
        { _id: objectId },
        { deletedAt: DateTime.now().toJSDate().toISOString() },
        { new: true },
      );

      if (!deletedSupplier) {
        throw new NotFoundException('Supplier not found');
      }

      return deletedSupplier;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message || 'Error deleting supplier', HttpStatus.BAD_REQUEST);
    }
  }

  async validIfEmailExists(email: string[]): Promise<void> {
    const supplier = await this.supplierModel.exists({
      contactInformation: { $elemMatch: { email: { $in: email } } },
    });

    if (supplier) {
      throw new HttpException(`EMAIL_ALREADY_EXISTS: ${email.join(', ')}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateContactInformation(
    supplierId: string,
    updateContactInformationDto: UpdateContactInformationDto,
  ): Promise<void> {
    try {
      const supplier = await this.supplierModel.findById(supplierId, {
        _id: 1,
        contactInformation: 1,
      });

      if (!supplier) {
        throw new HttpException('SUPPLIER_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const contactInformation = supplier.contactInformation.find(
        (c) => c.email === updateContactInformationDto.oldEmail,
      );

      const contactIndex = supplier.contactInformation.findIndex(
        (contact) => contact.email === updateContactInformationDto.oldEmail,
      );

      if (!contactInformation) {
        throw new HttpException('CONTACT_INFORMATION_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      // Soportar ambos nombres: newContactInformation y contactInformation
      const newData = updateContactInformationDto.newContactInformation;

      if (!newData) {
        throw new HttpException('NO_DATA_TO_UPDATE', HttpStatus.BAD_REQUEST);
      }

      // Only verify duplicates if the email is being changed
      if (newData.email && newData.email !== contactInformation.email) {
        // const emailAlreadyExists = await this.supplierModel.exists({
        //   _id: { $ne: supplierId },
        //   'contactInformation.email': newData.email,
        // });

        // if (emailAlreadyExists) {
        //   throw new HttpException(`EMAIL_ALREADY_EXISTS: ${newData.email}`, HttpStatus.BAD_REQUEST);
        // }
        // Verificar si el email existe en OTRO proveedor
        const emailExistsInOtherSupplier = await this.supplierModel.exists({
          _id: { $ne: supplierId },
          'contactInformation.email': newData.email,
        });

        if (emailExistsInOtherSupplier) {
          throw new HttpException(
            `EMAIL_ALREADY_EXISTS_IN_ANOTHER_SUPPLIER: ${newData.email}`,
            HttpStatus.CONFLICT,
          );
        }

        // ✅ VALIDACIÓN 2: Verificar si el email existe en ESTE MISMO proveedor
        const emailExistsInSameSupplier = supplier.contactInformation.some(
          (contact, idx) => idx !== contactIndex && contact.email === newData.email,
        );

        if (emailExistsInSameSupplier) {
          throw new HttpException(
            `EMAIL_ALREADY_EXISTS_IN_THIS_SUPPLIER: ${newData.email}`,
            HttpStatus.CONFLICT,
          );
        }
      }

      // Find the index of the email to update
      const emailIndex = supplier.contactInformation.findIndex(
        (email) => email.email === updateContactInformationDto.oldEmail,
      );

      if (emailIndex === -1) {
        throw new HttpException('CONTACT_INFORMATION_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const updateFields: any = {};

      // Update the email if it is provided and is different from the current
      if (newData.email && newData.email !== contactInformation.email) {
        updateFields[`contactInformation.${emailIndex}.email`] = newData.email;
      }

      // Update city if provided
      if (newData.city !== undefined) {
        updateFields[`contactInformation.${emailIndex}.city`] = newData.city;
      }

      // Update address if provided
      if (newData.address !== undefined) {
        updateFields[`contactInformation.${emailIndex}.address`] = newData.address;
      }

      // Update phone if provided
      if (newData.phone !== undefined) {
        updateFields[`contactInformation.${emailIndex}.phone`] = newData.phone;
      }

      // Update extension if provided
      if (newData.extensionNumber !== undefined) {
        updateFields[`contactInformation.${emailIndex}.extensionNumber`] = newData.extensionNumber;
      }

      // Update area if provided
      if (newData.area !== undefined) {
        updateFields[`contactInformation.${emailIndex}.area`] = newData.area;
      }

      // Update the isPrimary if provided
      if (newData.isPrimary !== undefined) {
        updateFields[`contactInformation.${emailIndex}.isPrimary`] = newData.isPrimary;

        // If marking as primary, unmark all other contacts as primary
        if (newData.isPrimary === true) {
          for (let i = 0; i < supplier.contactInformation.length; i++) {
            if (i !== emailIndex) {
              updateFields[`contactInformation.${i}.isPrimary`] = false;
            }
          }
        }
      }

      console.log('updateFields', updateFields);

      // Update if there are fields to update
      if (Object.keys(updateFields).length > 0) {
        await this.supplierModel.updateOne({ _id: supplierId }, { $set: updateFields });
      }
    } catch (error) {
      console.log('error', error);
      this.logger.error('Error updating contact information:', error);
      throw error;
    }
  }

  async updateBankInformation(supplierId: string, dto: UpdateBankInformationDto): Promise<void> {
    try {
      const supplier = await this.supplierModel.findById(supplierId, {
        _id: 1,
        bankInformation: 1,
      });

      if (!supplier) {
        throw new HttpException('SUPPLIER_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const bankInfo = supplier.bankInformation.find((b) => b.bankNumber === dto.oldBankNumber);

      const bankIndex = supplier.bankInformation.findIndex(
        (b) => b.bankNumber === dto.oldBankNumber,
      );

      if (!bankInfo) {
        throw new HttpException('BANK_INFORMATION_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const newData = dto.newBankInformation;

      if (!newData) {
        throw new HttpException('NO_DATA_TO_UPDATE', HttpStatus.BAD_REQUEST);
      }

      // Check if new Bank Number already exists
      if (newData.bankNumber && newData.bankNumber !== bankInfo.bankNumber) {
        // Check other suppliers
        const existsOther = await this.supplierModel.exists({
          _id: { $ne: supplierId },
          'bankInformation.bankNumber': newData.bankNumber,
        });

        if (existsOther) {
          throw new HttpException('BANK_ACCOUNT_EXISTS_IN_OTHER_SUPPLIER', HttpStatus.CONFLICT);
        }

        // Check same supplier
        const existsSame = supplier.bankInformation.some(
          (b, idx) => idx !== bankIndex && b.bankNumber === newData.bankNumber,
        );

        if (existsSame) {
          throw new HttpException('BANK_ACCOUNT_EXISTS_IN_THIS_SUPPLIER', HttpStatus.CONFLICT);
        }
      }

      const updateFields: any = {};

      const fieldsToUpdate = ['bankAccount', 'bankAccountType', 'bankNumber', 'certificateBank'];

      fieldsToUpdate.forEach((field) => {
        if (newData[field] !== undefined) {
          updateFields[`bankInformation.${bankIndex}.${field}`] = newData[field];
        }
      });

      console.log('updateBankFields', updateFields);

      if (Object.keys(updateFields).length > 0) {
        await this.supplierModel.updateOne({ _id: supplierId }, { $set: updateFields });
      }
    } catch (error) {
      this.logger.error('Error updating bank information:', error);
      throw error;
    }
  }
}
