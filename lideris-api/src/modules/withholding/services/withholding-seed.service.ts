import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  WithholdingTaxConcept,
  WithholdingTaxConceptDocument,
} from '../schemas/withholding-tax-concept.schema';
import {
  WithholdingIcaConcept,
  WithholdingIcaConceptDocument,
} from '../schemas/withholding-ica-concept.schema';
import { ICA_RETENTION_SEED_2026 } from '../seeds/withholding-ica.seed';
import { WITHHOLDING_TAX_SEED_2026 } from '../seeds/withholding-tax.seed';

@Injectable()
export class WithholdingSeedService {
  private readonly logger = new Logger(WithholdingSeedService.name);

  constructor(
    @InjectModel(WithholdingTaxConcept.name)
    private readonly withholdingModel: Model<WithholdingTaxConceptDocument>,
    @InjectModel(WithholdingIcaConcept.name)
    private readonly icaModel: Model<WithholdingIcaConceptDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    // await this.seedWithholdingTax();
    // await this.seedIcaRetention();
  }

  async executeSeed(): Promise<string> {
    await this.seedWithholdingTax();
    await this.seedIcaRetention();

    return `Seed executed successfully`;
  }

  private async seedWithholdingTax(): Promise<void> {
    const count = await this.withholdingModel.countDocuments({
      taxYear: 2026,
      isActive: true,
    });

    if (count > 0) {
      this.logger.log(
        `Withholding tax concepts for 2026 already seeded (${count} records). Skipping.`,
      );

      return;
    }

    try {
      const result = await this.withholdingModel.insertMany(WITHHOLDING_TAX_SEED_2026, {
        ordered: false,
      });

      this.logger.log(`✅ Seeded ${result.length} withholding tax concepts for 2026.`);
    } catch (error) {
      this.logger.error('❌ Error seeding withholding tax concepts:', error);
    }
  }

  private async seedIcaRetention(): Promise<void> {
    const count = await this.icaModel.countDocuments({
      taxYear: 2026,
      isActive: true,
    });

    if (count > 0) {
      this.logger.log(
        `ICA retention concepts for 2026 already seeded (${count} records). Skipping.`,
      );

      return;
    }

    try {
      const result = await this.icaModel.insertMany(ICA_RETENTION_SEED_2026, { ordered: false });

      this.logger.log(`✅ Seeded ${result.length} ICA retention concepts for 2026.`);
    } catch (error) {
      this.logger.error('❌ Error seeding ICA retention concepts:', error);
    }
  }
}
