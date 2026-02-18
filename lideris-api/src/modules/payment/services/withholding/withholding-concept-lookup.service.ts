import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WithholdingIcaConcept } from 'src/modules/withholding/schemas/withholding-ica-concept.schema';
import { WithholdingTaxConcept } from 'src/modules/withholding/schemas/withholding-tax-concept.schema';

import { CURRENT_TAX_YEAR, MAX_CANDIDATE_CONCEPTS } from '../../constants/withholding';
import { OperationType, SupplierTaxProfile } from '../../dto/withholding-calculation.dto';

@Injectable()
export class WithholdingConceptLookupService {
  private readonly logger = new Logger(WithholdingConceptLookupService.name);

  constructor(
    @InjectModel(WithholdingTaxConcept.name)
    private readonly taxConceptModel: Model<WithholdingTaxConcept>,
    @InjectModel(WithholdingIcaConcept.name)
    private readonly icaConceptModel: Model<WithholdingIcaConcept>,
  ) {}

  /**
   * Retorna conceptos de ReteFuente + ReteIVA candidatos.
   * Filtrado inteligente para reducir tokens.
   */
  async findTaxConcepts(
    operationType: OperationType,
    supplier: SupplierTaxProfile,
    grossAmount: number,
  ): Promise<WithholdingTaxConcept[]> {
    const baseFilter: any = {
      taxYear: CURRENT_TAX_YEAR,
      isActive: true,
    };

    // Filtrar por tipo de persona
    if (supplier.personType === 'natural') {
      baseFilter.appliesTo = { $in: ['BOTH', 'NATURAL_PERSON'] };
    } else {
      baseFilter.appliesTo = { $in: ['BOTH', 'LEGAL_ENTITY'] };
    }

    // Pre-filtro por tipo de operación → reducir conceptos irrelevantes
    const codeFilters = this.getCodePrefixesForOperation(operationType);

    if (codeFilters.length > 0) {
      baseFilter.$or = [
        // Conceptos que matchean por tipo de operación
        { code: { $regex: codeFilters.join('|'), $options: 'i' } },
        // Siempre incluir ReteIVA (aplica a casi todo)
        { taxType: 'VAT' },
        // Si tiene CIIU, buscar también por CIIU
        ...(supplier.ciiuCode ? [{ suggestedCiiuCodes: supplier.ciiuCode }] : []),
      ];
    }

    const concepts = await this.taxConceptModel
      .find(baseFilter)
      .sort({ taxType: 1, code: 1 })
      .limit(MAX_CANDIDATE_CONCEPTS * 2) // traemos más y filtramos
      .lean();

    // Filtrar por base mínima (si el monto no supera la base, no aplica)
    const filtered = concepts.filter((c) => {
      if (!c.minimumBase || c.minimumBase.value === 0) return true;

      return grossAmount >= c.minimumBase.value;
    });

    this.logger.debug(
      `📋 Tax concepts: ${concepts.length} found, ${filtered.length} after base filter`,
    );

    return filtered.slice(0, MAX_CANDIDATE_CONCEPTS);
  }

  /**
   * Retorna conceptos de ReteICA candidatos para el municipio del proveedor.
   */
  async findIcaConcepts(
    operationType: OperationType,
    supplier: SupplierTaxProfile,
  ): Promise<WithholdingIcaConcept[]> {
    if (!supplier.municipality) {
      this.logger.warn('⚠️ No municipality for supplier — skipping ICA');

      return [];
    }

    const filter: any = {
      taxYear: CURRENT_TAX_YEAR,
      isActive: true,
      municipality: { $regex: new RegExp(`^${supplier.municipality}$`, 'i') },
    };

    // Si tiene CIIU, priorizar por CIIU
    if (supplier.ciiuCode) {
      // Primero buscar match exacto por CIIU
      const byCode = await this.icaConceptModel
        .find({ ...filter, ciiuCodes: supplier.ciiuCode })
        .lean();

      if (byCode.length > 0) {
        this.logger.debug(`📋 ICA: ${byCode.length} concepts matched by CIIU ${supplier.ciiuCode}`);

        return byCode;
      }
    }

    // Si no hay CIIU o no matcheó, filtrar por sector según tipo de operación
    const sectorFilter = this.getSectorForOperation(operationType);

    if (sectorFilter) {
      filter.sector = sectorFilter;
    }

    const concepts = await this.icaConceptModel
      .find(filter)
      .sort({ activityCode: 1 })
      .limit(8)
      .lean();

    this.logger.debug(`📋 ICA concepts: ${concepts.length} found for ${supplier.municipality}`);

    return concepts;
  }

  // ─── Helpers para pre-filtro ───

  private getCodePrefixesForOperation(type: OperationType): string[] {
    const map: Record<OperationType, string[]> = {
      service: ['SERVICE_', 'FEES_'],
      purchase: ['PURCHASE_'],
      lease: ['LEASE_'],
      fees: ['FEES_', 'SERVICE_'],
      construction: ['CONTRACT_CONSTRUCTION', 'CONTRACT_PUBLIC'],
      software: ['SOFTWARE_', 'SERVICE_SOFTWARE'],
      other: ['OTHER_INCOME', 'SERVICE_GENERAL'],
    };

    return map[type] || [];
  }

  private getSectorForOperation(type: OperationType): string | null {
    const map: Record<OperationType, string | null> = {
      service: 'SERVICES',
      purchase: 'COMMERCIAL',
      lease: 'SERVICES',
      fees: 'SERVICES',
      construction: 'SERVICES',
      software: 'SERVICES',
      other: null, // buscar todos
    };

    return map[type] ?? null;
  }
}
