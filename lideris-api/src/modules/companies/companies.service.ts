import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Model, UpdateQuery } from 'mongoose';
import CreateCompanyDto from '@shared/dtos/companies/create-company.dto';
import PaginationDto from '@shared/dtos/pagination.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UpdateCompanyDto } from '@shared/dtos/companies/update-company.dto';
import { ValidateUniqueFields } from '@shared/utils/validate-unique-fields.util';
import { Apps } from '@shared/schemas/apps.schema';
import { Parents } from '@shared/schemas/parents.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';

import { AppsService } from '../apps/apps.service';
import { ParentsService } from '../apps/parents.service';

@Injectable()
export class CompaniesService {
  private readonly logger = new Logger(CompaniesService.name);

  constructor(
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    private readonly eventEmitter: EventEmitter2,
    private readonly appService: AppsService,
    private readonly parentService: ParentsService,
  ) {}

  /**
   * Create a new company
   * @param createCompanyDto - The company data to create
   * @returns The created company
   */
  async createCompany(createCompanyDto: CreateCompanyDto): Promise<CompanyDocument> {
    try {
      await ValidateUniqueFields.validateUniqueFields(this.companyModel, createCompanyDto);

      if (createCompanyDto.apps) {
        for (const appId of createCompanyDto.apps) {
          await this.appService.findOne(appId.toString());
        }
      }

      const company = new this.companyModel(createCompanyDto);

      if (createCompanyDto.parents) {
        const invalidParents = [];

        for (const parentId of createCompanyDto.parents) {
          const parent = await this.parentService.findOne(parentId.toString());

          const isValidParent = createCompanyDto.apps.some(
            (appId) => parent.app.toString() === appId.toString(),
          );

          if (!isValidParent) {
            invalidParents.push(parentId);
          }
        }

        if (invalidParents.length > 0) {
          throw new HttpException(
            `The following parents do not belong to any of the specified apps: ${invalidParents.join(', ')}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      const savedCompany = await company.save();

      this.eventEmitter.emit('company.created', savedCompany._id);
      this.eventEmitter.emit('initialize.company.enums', savedCompany._id.toString());

      return savedCompany;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all companies
   * @param pagination - The pagination options
   * @returns Array of companies
   */
  async findAllCompanies(pagination: PaginationDto) /* : Promise<CompanyDocument[]> */ {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const companies = (await this.companyModel
        .find({ deletedAt: null })
        .populate({ path: 'apps', model: Apps.name })
        .populate({ path: 'parents', model: Parents.name })
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean()
        .exec()) as CompanyDocument[];

      // Procesamos cada empresa para insertar los parents dentro de sus apps correspondientes
      const companiesWithParentsInApps = companies.map((company) => {
        // Si no hay apps o parents, devolvemos la company tal cual
        if (!company.apps || !Array.isArray(company.apps)) {
          return company;
        }

        // Mapeamos cada app para incluir sus parents relacionados
        const appsWithParents = company.apps.map((app) => {
          const appIdStr = app._id.toString();

          const associatedParents = (company.parents || []).filter(
            (parent: any) => parent.app?.toString() === appIdStr,
          );

          return {
            ...app,
            parents: associatedParents,
          };
        });

        delete company.parents;

        return {
          ...company,
          apps: appsWithParents,
        };
      });

      const totalcompanies = await this.companyModel.countDocuments({ deletedAt: null });

      return paginateDataUtil(companiesWithParentsInApps, totalcompanies, pagination);
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find all companies without paging
   * @returns Array of companies
   */
  async findAllCompaniesWithoutPaging(): Promise<CompanyDocument[]> {
    try {
      return await this.companyModel.find({ deletedAt: null }).lean().exec();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a company by name
   * @param name - The company name
   * @returns The company
   */
  async findCompanyByName(name: string): Promise<CompanyDocument | null> {
    try {
      return await this.companyModel
        .findOne({
          name: { $regex: name, $options: 'i' },
          deletedAt: null,
        })
        .populate({ path: 'apps', model: Apps.name })
        .populate({ path: 'parents', model: Parents.name })
        .exec();
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find a company by id
   * @param companyId - The company id
   * @returns The company
   */
  async findCompanyById(companyId: string): Promise<CompanyDocument> {
    try {
      const company = await this.companyModel
        .findById(companyId)
        .populate({ path: 'apps', model: Apps.name })
        .populate({ path: 'parents', model: Parents.name })
        .lean()
        .exec();

      if (!company) {
        throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
      }

      if (!company.apps || !Array.isArray(company.apps)) {
        return company;
      }

      const appsWithParents = company.apps.map((app: any) => {
        const appIdStr = app._id.toString();

        const associatedParents = (company.parents || []).filter(
          (parent: any) => parent.app?.toString() === appIdStr,
        );

        return {
          ...app,
          parents: associatedParents,
        };
      });

      delete company.parents;

      return {
        ...company,
        apps: appsWithParents,
      } as unknown as CompanyDocument;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  async existsCompany(companyId: string): Promise<boolean> {
    try {
      const company = await this.companyModel.exists({ _id: companyId }).lean();

      if (!company) {
        throw new HttpException('Company not found', HttpStatus.NOT_FOUND);
      }

      return true;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a company
   * @param companyId - The company id
   * @param updateCompanyDto - The company data to update
   * @returns The updated company
   */
  async updateCompany(
    companyId: string,
    updateCompanyDto: UpdateCompanyDto,
  ) /* : Promise<CompanyDocument | null> */ {
    try {
      const company = await this.companyModel
        .findById(companyId)
        .populate({ path: 'apps', model: Apps.name })
        .populate({ path: 'parents', model: Parents.name })
        .lean()
        .exec();

      const updateQuery: UpdateQuery<CompanyDocument> = { ...updateCompanyDto };

      console.log('updateCompanyDto', updateQuery);

      if (updateCompanyDto.addApps && updateCompanyDto.addParents) {
        throw new HttpException(
          'You cannot add both apps and parents at the same time',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (updateCompanyDto.removeApps && updateCompanyDto.removeParents) {
        throw new HttpException(
          'You cannot remove both apps and parents at the same time',
          HttpStatus.BAD_REQUEST,
        );
      }

      if (updateCompanyDto.addApps) {
        for (const appId of updateCompanyDto.addApps) {
          await this.appService.findOne(appId.toString());
          updateQuery.$addToSet = { apps: appId };
        }
      }

      if (updateCompanyDto.removeApps) {
        for (const appId of updateCompanyDto.removeApps) {
          await this.appService.findOne(appId.toString());

          const isValidApp = company.apps.some((app) => app._id.toString() === appId.toString());

          if (!isValidApp) {
            throw new HttpException(
              `The app ${appId} does not belong to the company`,
              HttpStatus.BAD_REQUEST,
            );
          }

          updateQuery.$pull = { apps: appId };
        }
      }

      if (updateCompanyDto.addParents) {
        for (const parentId of updateCompanyDto.addParents) {
          const parent = await this.parentService.findOne(parentId.toString());

          // console.log(parent);

          const isValidParent = company.apps.some((appId) => {
            return parent.app._id.toString() === appId._id.toString();
          });

          if (!isValidParent) {
            throw new HttpException(
              `The parent ${parentId} does not belong to any of the specified apps`,
              HttpStatus.BAD_REQUEST,
            );
          }

          updateQuery.$addToSet = { parents: parentId };
        }
      }

      if (updateCompanyDto.removeParents) {
        for (const parentId of updateCompanyDto.removeParents) {
          await this.parentService.findOne(parentId.toString());

          const isValidParent = company.parents.some(
            (parent) => parent._id.toString() === parentId.toString(),
          );

          if (!isValidParent) {
            throw new HttpException(
              `The parent ${parentId} does not exist on this company`,
              HttpStatus.BAD_REQUEST,
            );
          }

          updateQuery.$pull = { parents: parentId };
        }
      }

      if (updateCompanyDto.name) {
        if (updateCompanyDto.name.toLowerCase() === company.name.trim().toLowerCase()) {
          throw new HttpException(
            'You cannot update the name to the same name',
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      if (updateCompanyDto.isActive && updateCompanyDto.isActive === true) {
        updateCompanyDto.isActive = updateCompanyDto.isActive;
        updateCompanyDto.deletedAt = null;

        // TODO: Descomeentar cuando funcione la asignacion de permisos
        // this.eventEmitter.emit('company.created', companyId);
        this.eventEmitter.emit('initialize.company.enums', companyId);
        this.eventEmitter.emit('company.created', companyId);
        this.eventEmitter.emit('initialize.company.enums', companyId);
      }

      /**
       * Add bank account
       */
      if (updateCompanyDto.addBankAccount) {
        const addBankAccount = await this.companyModel.findById(companyId);

        addBankAccount.bankAccounts.push(updateCompanyDto.addBankAccount);

        // Se actualiza la empresa para que valide el duplicado de numeros de cuenta bancaria
        await addBankAccount.save();
      }

      /**
       * Remove bank account
       */
      if (updateCompanyDto.removeBankAccount) {
        updateQuery.$pull = {
          bankAccounts: {
            bankNumber: updateCompanyDto.removeBankAccount,
          },
        };
      }

      return await this.companyModel.findByIdAndUpdate(companyId, updateQuery, { new: true });
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Delete a company
   * @param companyId - The company id
   * @returns The deleted company
   */
  async deleteCompany(companyId: string): Promise<CompanyDocument | null> {
    try {
      await this.findCompanyById(companyId);

      const result = await this.companyModel.findOneAndUpdate(
        { _id: companyId },
        { isActive: false, deletedAt: new Date() },
        { new: true },
      );

      this.eventEmitter.emit('company.deleted', companyId);

      return result;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }
}
