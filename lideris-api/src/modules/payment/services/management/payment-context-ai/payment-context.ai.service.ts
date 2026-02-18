import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, FilterQuery } from 'mongoose';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';

import { PaymentRecords, PaymentDocument } from '../../../schemas/payment.schema';
import { PaymentStatus } from '../../../enums/payment.enum';

// ==========================================
// INTERFACES
// ==========================================

export interface PaymentContextFilters {
  companyId: string;
  lookbackDays?: number;
  maxCandidates?: number;
  dateRange?: { from?: string; to?: string };
  amountRange?: { min?: number; max?: number };
  supplierId?: string;
  identificationNumber?: string;
  accountNumber?: string;
  invoiceNumber?: string;
  currency?: string;
}

/**
 * Candidato de pago — solo los campos que la IA necesita para hacer matching.
 */
export interface PaymentCandidate {
  paymentId: string;
  serial: string;
  status: string;
  beneficiary: {
    name: string;
    identificationNumber: string;
    bankingInfo: {
      bankName: string;
      accountNumber: string;
    };
  };
  amounts: {
    netPaymentAmount: number;
    pendingBalance: number;
    approvedAmount: number;
  };
  dueDate?: Date;
  executionDate?: Date;
  paymentDate?: Date;
  hasExistingSupportDocuments: boolean;
}

export interface PaymentContextResult {
  candidates: PaymentCandidate[];
  totalFound: number;
  filters: PaymentContextFilters;
  buildTime: number;
}

// ==========================================
// CONSTANTES
// ==========================================

const DEFAULT_LOOKBACK_DAYS = 90;
const DEFAULT_MAX_CANDIDATES = 500;

const MATCHABLE_STATUSES: PaymentStatus[] = [
  PaymentStatus.PAYMENT_EXECUTED,
  PaymentStatus.IN_BANK_VERIFICATION,
  PaymentStatus.PAID,
  PaymentStatus.PARTIALLY_PAID,
  PaymentStatus.PENDING_TREASURY_PAYMENT,
  PaymentStatus.APPROVED_TOTAL,
  PaymentStatus.APPROVED_PARTIAL,
  PaymentStatus.RETENTION_APPLIED,
  PaymentStatus.SCHEDULED,
];

/** Solo los campos que necesitamos de MongoDB */
const PROJECTION = {
  _id: 1,
  serial: 1,
  status: 1,
  beneficiary: 1,
  netPaymentAmount: 1,
  approvedAmount: 1,
  pendingBalance: 1,
  dueDate: 1,
  executionDate: 1,
  paymentDate: 1,
  supportDocuments: 1,
} as const;

// ==========================================
// SERVICIO
// ==========================================

@Injectable()
export class PaymentContextAiService {
  private readonly logger = new Logger(PaymentContextAiService.name);

  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  /**
   * Obtiene los pagos candidatos para el matching.
   * La IA se encarga de toda la lógica de comparación/normalización.
   */
  async execute(filters: PaymentContextFilters): Promise<PaymentContextResult> {
    const startTime = Date.now();

    await this.validateCompany(filters.companyId);

    const effectiveFilters: PaymentContextFilters = {
      ...filters,
      lookbackDays: filters.lookbackDays ?? DEFAULT_LOOKBACK_DAYS,
      maxCandidates: filters.maxCandidates ?? DEFAULT_MAX_CANDIDATES,
    };

    const query = this.buildQuery(effectiveFilters);

    this.logger.log(
      `Building payment context for company ${filters.companyId} — ` +
        `lookback: ${effectiveFilters.lookbackDays}d, max: ${effectiveFilters.maxCandidates}`,
    );

    const payments = await this.paymentModel
      .find(query, PROJECTION)
      .sort({ dueDate: -1, netPaymentAmount: -1 })
      .limit(effectiveFilters.maxCandidates!)
      .lean()
      .exec();

    const candidates = payments.map((p) => this.mapToCandidate(p));
    const buildTime = Date.now() - startTime;

    this.logger.log(`Payment context built: ${candidates.length} candidates in ${buildTime}ms`);

    return {
      candidates,
      totalFound: candidates.length,
      filters: effectiveFilters,
      buildTime,
    };
  }

  // ==========================================
  // QUERY
  // ==========================================

  private buildQuery(filters: PaymentContextFilters): FilterQuery<PaymentDocument> {
    const query: FilterQuery<PaymentDocument> = {
      companyId: new Types.ObjectId(filters.companyId),
      status: { $in: MATCHABLE_STATUSES },
    };

    if (filters.supplierId) {
      query.supplierId = new Types.ObjectId(filters.supplierId);
    }

    if (filters.identificationNumber) {
      query['beneficiary.identificationNumber'] = filters.identificationNumber;
    }

    if (filters.accountNumber) {
      query['beneficiary.bankingInfo.accountNumber'] = filters.accountNumber;
    }

    if (filters.invoiceNumber) {
      query['linkedInvoices.invoiceNumber'] = filters.invoiceNumber;
    }

    if (filters.currency) {
      query.currency = filters.currency;
    }

    // Fecha: dateRange explícito o lookbackDays por defecto
    if (filters.dateRange) {
      const dateFilter: Record<string, Date> = {};

      if (filters.dateRange.from) dateFilter.$gte = new Date(filters.dateRange.from);
      if (filters.dateRange.to) dateFilter.$lte = new Date(filters.dateRange.to);

      if (Object.keys(dateFilter).length > 0) {
        query.dueDate = dateFilter;
      }
    } else if (filters.lookbackDays) {
      const lookbackDate = new Date();

      lookbackDate.setDate(lookbackDate.getDate() - filters.lookbackDays);
      query.dueDate = { $gte: lookbackDate };
    }

    if (filters.amountRange) {
      const amountFilter: Record<string, number> = {};

      if (filters.amountRange.min !== undefined) amountFilter.$gte = filters.amountRange.min;
      if (filters.amountRange.max !== undefined) amountFilter.$lte = filters.amountRange.max;

      if (Object.keys(amountFilter).length > 0) {
        query.netPaymentAmount = amountFilter;
      }
    }

    return query;
  }

  // ==========================================
  // MAPPER
  // ==========================================

  private mapToCandidate(payment: Record<string, any>): PaymentCandidate {
    const beneficiary = payment.beneficiary || {};
    const bankingInfo = beneficiary.bankingInfo || {};
    const supportDocs = payment.supportDocuments || [];

    return {
      paymentId: payment._id.toString(),
      serial: payment.serial || '',
      status: payment.status,
      beneficiary: {
        name: beneficiary.name || '',
        identificationNumber: beneficiary.identificationNumber || '',
        bankingInfo: {
          bankName: bankingInfo.bankName || '',
          accountNumber: bankingInfo.accountNumber || '',
        },
      },
      amounts: {
        netPaymentAmount: payment.netPaymentAmount ?? 0,
        approvedAmount: payment.approvedAmount ?? 0,
        pendingBalance: payment.pendingBalance ?? 0,
      },
      dueDate: payment.dueDate,
      executionDate: payment.executionDate,
      paymentDate: payment.paymentDate,
      hasExistingSupportDocuments: supportDocs.length > 0,
    };
  }

  // ==========================================
  // VALIDACIÓN
  // ==========================================

  private async validateCompany(companyId: string): Promise<void> {
    const exists = await this.companyModel.exists({
      _id: new Types.ObjectId(companyId),
    });

    if (!exists) {
      throw new NotFoundException('COMPANY_NOT_FOUND');
    }
  }
}
