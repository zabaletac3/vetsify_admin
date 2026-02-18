import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  WithholdingIcaConcept,
  WithholdingIcaConceptDocument,
} from '../schemas/withholding-ica-concept.schema';
import {
  WithholdingTaxConcept,
  WithholdingTaxConceptDocument,
} from '../schemas/withholding-tax-concept.schema';
import { DeclarantStatus, SpecialRateType, RetentionTaxType } from '../enums/withholding.enum';
import {
  CalculateIcaInputDto,
  CalculateRetentionInputDto,
  IcaRetentionResultResponseDto,
  RetentionResultResponseDto,
} from '../dtos/withholding.dto';

@Injectable()
export class WithholdingService {
  private readonly logger = new Logger(WithholdingService.name);

  constructor(
    @InjectModel(WithholdingTaxConcept.name)
    private readonly withholdingModel: Model<WithholdingTaxConceptDocument>,
    @InjectModel(WithholdingIcaConcept.name)
    private readonly icaModel: Model<WithholdingIcaConceptDocument>,
  ) {}

  // ─────────────────────────────────────────────────────────
  // WITHHOLDING TAX CALCULATION (Retefuente)
  // ─────────────────────────────────────────────────────────

  async calculateWithholding(
    input: CalculateRetentionInputDto,
  ): Promise<RetentionResultResponseDto> {
    const taxYear = input.taxYear ?? new Date().getFullYear();

    const concept = await this.withholdingModel.findOne({
      code: input.conceptCode.toUpperCase(),
      taxYear,
      isActive: true,
    });

    if (!concept) {
      throw new NotFoundException(
        `Concepto '${input.conceptCode}' no encontrado para el año ${taxYear}.`,
      );
    }

    // Check minimum base
    const exceedsMinimumBase =
      concept.minimumBase.value === 0 || input.grossAmount >= concept.minimumBase.value;

    // Find applicable rate
    const applicableRate = this.findApplicableRate(concept, input.isDeclarant);

    if (!applicableRate) {
      throw new NotFoundException(
        `No se encontró tarifa aplicable para '${input.conceptCode}' ` +
          `(declarante: ${input.isDeclarant}).`,
      );
    }

    // Handle special rate types
    if (applicableRate.specialRateType === SpecialRateType.TAX_TABLE) {
      return {
        conceptName: concept.name,
        conceptCode: concept.code,
        grossAmount: input.grossAmount,
        minimumBase: concept.minimumBase.value,
        exceedsMinimumBase,
        appliedRate: 0,
        retainedAmount: 0,
        netPayable: input.grossAmount,
      };
    }

    const retainedAmount = exceedsMinimumBase
      ? Math.round(input.grossAmount * (applicableRate.rate / 100))
      : 0;

    return {
      conceptName: concept.name,
      conceptCode: concept.code,
      grossAmount: input.grossAmount,
      minimumBase: concept.minimumBase.value,
      exceedsMinimumBase,
      appliedRate: applicableRate.rate,
      retainedAmount,
      netPayable: input.grossAmount - retainedAmount,
    };
  }

  // ─────────────────────────────────────────────────────────
  // ICA CALCULATION (ReteICA)
  // ─────────────────────────────────────────────────────────

  async calculateIca(dto: CalculateIcaInputDto): Promise<IcaRetentionResultResponseDto> {
    const year = dto.taxYear ?? new Date().getFullYear();

    console.log({
      dto,
      year,
    });

    const concept = await this.icaModel.findOne({
      activityCode: dto.activityCode.toUpperCase(),
      municipality: { $regex: dto.municipality, $options: 'i' },
      taxYear: year,
      isActive: true,
    });

    console.log({
      concept,
    });

    if (!concept) {
      throw new NotFoundException(
        `Actividad ICA '${dto.activityCode}' no encontrada para ${dto.municipality} año ${year}.`,
      );
    }

    const rateAsPercentage = concept.ratePerMil / 1000;
    const retainedAmount = Math.round(dto.grossAmount * rateAsPercentage);

    return {
      activityName: concept.name,
      activityCode: concept.activityCode,
      grossAmount: dto.grossAmount,
      ratePerMil: concept.ratePerMil,
      rateAsPercentage: concept.ratePerMil / 10, // For display: 10‰ = 1%
      retainedAmount,
      netPayable: dto.grossAmount - retainedAmount,
    };
  }

  // ─────────────────────────────────────────────────────────
  // QUERY METHODS
  // ─────────────────────────────────────────────────────────

  async getWithholdingTable(
    taxYear: number,
    taxType?: RetentionTaxType,
  ): Promise<WithholdingTaxConcept[]> {
    console.log({
      taxYear,
      taxType,
    });
    const filter: any = { taxYear, isActive: true };

    if (taxType) filter.taxType = taxType;

    return this.withholdingModel.find().sort({ code: 1 }).exec();
  }

  async getIcaTable(municipio: string, taxYear: number): Promise<WithholdingIcaConcept[]> {
    return this.icaModel
      .find({ municipio, taxYear, isActive: true })
      .sort({ activityCode: 1 })
      .exec();
  }

  async getWithholdingConcept(code: string, taxYear: number): Promise<WithholdingTaxConcept> {
    const concept = await this.withholdingModel.findOne({
      code: code.toUpperCase(),
      taxYear,
      isActive: true,
    });

    if (!concept) {
      throw new NotFoundException(`Concepto '${code}' no encontrado.`);
    }

    return concept;
  }

  // ─────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────

  private findApplicableRate(concept: WithholdingTaxConceptDocument, isDeclarant: boolean) {
    // First try NOT_APPLICABLE (same rate regardless)
    const universal = concept.rates.find(
      (r) => r.declarantStatus === DeclarantStatus.NOT_APPLICABLE,
    );

    if (universal) return universal;

    // Then match by declarant status
    const status = isDeclarant ? DeclarantStatus.DECLARANT : DeclarantStatus.NON_DECLARANT;

    return concept.rates.find((r) => r.declarantStatus === status);
  }
}
