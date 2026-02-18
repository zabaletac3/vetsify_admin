import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import CreateEnumParameterDto from '@shared/dtos/enums-parameter/create-enum-parameter.dto';

import { CompaniesService } from '../companies/companies.service';
import { EnumParameterService } from '../enums-parameters/enum.parameter.service';

@Injectable()
export class InitializeEnumsCompanyEvent {
  private readonly logger = new Logger(InitializeEnumsCompanyEvent.name);

  constructor(
    private readonly enumParameterService: EnumParameterService,
    private readonly companyService: CompaniesService,
  ) {}

  @OnEvent('initialize.company.enums')
  async initializeEnumsCompany(companyId: string) {
    try {
      await this.companyService.findCompanyById(companyId);

      await this.enumParameterService.initializeEnumsCompany(companyId);
    } catch (e) {
      this.logger.error(e);
    }
  }

  @OnEvent('default.enum.parameter.created')
  async createDefaultEnumParameter(defaultEnumParameterId: string) {
    try {
      const defaultEnumParameter = await this.enumParameterService.findOne(defaultEnumParameterId);
      const companies = await this.companyService.findAllCompaniesWithoutPaging();

      if (!defaultEnumParameter) {
        this.logger.error('Default enum parameter not found');

        return;
      }

      if (!companies || companies.length === 0) {
        this.logger.error('No companies found');

        return;
      }

      const { name, description, values } = defaultEnumParameter;

      await Promise.all(
        companies.map(async (company) => {
          const newEnumParameter: CreateEnumParameterDto = {
            name,
            description,
            isDefault: false,
            companyId: company._id.toString(),
            values,
          };

          return this.enumParameterService.create(newEnumParameter);
        }),
      );
    } catch (e) {
      this.logger.error(e);
    }
  }
}
