import { Injectable, Logger } from '@nestjs/common';

import { DocumentAnalyzerAiService } from './management/document-analyzer-ai/document-analyzer.ai.service';
import { PaymentContextAiService } from './management/payment-context-ai/payment-context.ai.service';
import { MatchingAgentService } from './management/matching-agent/matching-agent.service';
import { DocumentContext } from './management/document-analyzer-ai/interfaces';
import { PaymentContextResult } from './management/payment-context-ai/interfaces';
import {
  MatchingResult,
  MatchingAgentInput,
  SimplifiedMatchingResult,
  DocumentPayment,
  MatchedPayment,
  UnmatchedPayment,
} from './management/matching-agent/interfaces';

/**
 * Input para el proceso de sincronización de pagos
 */
export interface SyncPaymentsInput {
  documentUrl: string;
  companyId: string;
  lookbackDays?: number;
  dateRange?: { from?: Date | string; to?: Date | string };
  maxCandidates?: number;
}

/**
 * Resultado completo del proceso de sincronización
 */
export interface SyncPaymentsResult extends SimplifiedMatchingResult {
  totalCandidates: number;
}

export type { DocumentPayment, MatchedPayment, UnmatchedPayment };

@Injectable()
export class SyncPaymentsService {
  private readonly logger = new Logger(SyncPaymentsService.name);

  constructor(
    private readonly documentAnalyzerAiService: DocumentAnalyzerAiService,
    private readonly paymentContextAiService: PaymentContextAiService,
    private readonly matchingAgentService: MatchingAgentService,
  ) {}

  /**
   * Proceso completo:
   * 1. PARALELO: DocumentAnalyzer + PaymentContext
   * 2. MatchingAgent con los resultados
   */
  async execute(input: SyncPaymentsInput, userId: string): Promise<SyncPaymentsResult> {
    this.logger.log(`🔄 SYNC PAYMENTS - Starting`);
    this.logger.log(`   Document: ${input.documentUrl.slice(0, 50)}...`);
    this.logger.log(`   Company: ${input.companyId}`);

    // FASE 1: Paralelo
    const phase1Start = Date.now();

    const [documentAnalysis, paymentContext] = await Promise.all([
      this.runDocumentAnalysis(input.documentUrl),
      this.runPaymentContext(input),
    ]);

    this.logger.log(`   ✅ Phase 1 complete in ${Date.now() - phase1Start}ms`);

    if (!documentAnalysis.isValid) {
      this.logger.warn(`   ⚠️ Document invalid: ${documentAnalysis.invalidReasons?.join(', ')}`);
    }

    // FASE 2: Matching
    this.logger.log(
      `📌 Phase 2: Matching ${documentAnalysis.transactions.length} transactions vs ${paymentContext.candidates.length} candidates`,
    );

    const phase2Start = Date.now();
    const matchingResult = await this.runMatching(documentAnalysis, paymentContext);

    this.logger.log(`   ✅ Phase 2 complete in ${Date.now() - phase2Start}ms`);

    // Resultado simplificado
    const simplifiedResult = this.matchingAgentService.toSimplifiedResult(
      matchingResult,
      documentAnalysis as any,
    );

    return {
      ...simplifiedResult,
      totalCandidates: paymentContext.candidates.length,
    };
  }

  private async runDocumentAnalysis(documentUrl: string): Promise<DocumentContext> {
    this.logger.log(`   🔍 Starting document analysis...`);
    const start = Date.now();

    const result = await this.documentAnalyzerAiService.processDocument(documentUrl);

    this.logger.log(
      `   ✅ Document analysis complete (${Date.now() - start}ms) - ${result.transactions.length} transactions`,
    );

    return result;
  }

  private async runPaymentContext(input: SyncPaymentsInput): Promise<PaymentContextResult> {
    this.logger.log(`   💳 Starting payment context query...`);
    const start = Date.now();

    const result = await this.paymentContextAiService.execute({
      companyId: input.companyId,
      lookbackDays: input.dateRange ? undefined : input.lookbackDays,
      maxCandidates: input.maxCandidates,
      dateRange: input.dateRange
        ? {
            from: input.dateRange.from ? new Date(input.dateRange.from).toISOString() : undefined,
            to: input.dateRange.to ? new Date(input.dateRange.to).toISOString() : undefined,
          }
        : undefined,
    });

    this.logger.log(
      `   ✅ Payment context complete (${Date.now() - start}ms) - ${result.candidates.length} candidates`,
    );

    return result;
  }

  /**
   * Ejecuta el matching — mapeo directo sin indexes ni hints
   */
  private async runMatching(
    documentAnalysis: DocumentContext,
    paymentContext: PaymentContextResult,
  ): Promise<MatchingResult> {
    const matchingInput: MatchingAgentInput = {
      documentContext: {
        documentType: documentAnalysis.documentType,
        bank: documentAnalysis.bank,
        transactions: documentAnalysis.transactions,
        totalAmount: documentAnalysis.totalAmount,
      },
      paymentContext: {
        candidates: paymentContext.candidates.map((c) => ({
          paymentId: c.paymentId.toString(),
          serial: c.serial,
          status: c.status,
          beneficiary: {
            name: c.beneficiary.name,
            identificationNumber: c.beneficiary.identificationNumber,
            bankingInfo: {
              bankName: c.beneficiary.bankingInfo.bankName,
              accountNumber: c.beneficiary.bankingInfo.accountNumber,
            },
          },
          amounts: {
            netPaymentAmount: c.amounts.netPaymentAmount,
            pendingBalance: c.amounts.pendingBalance,
            approvedAmount: c.amounts.approvedAmount,
          },
        })),
      },
    };

    return this.matchingAgentService.execute(matchingInput);
  }
}
