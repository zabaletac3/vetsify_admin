import { Injectable, Logger } from '@nestjs/common';
import { LangChainProvider } from '@shared/providers/lang-chain.provider';
import { HumanMessage, SystemMessage } from 'langchain';

import { matchingSystemPrompt } from './system.prompt';
import {
  MatchingAgentInput,
  MatchingResult,
  TransactionMatchResult,
  PaymentMatch,
  SimplifiedMatchingResult,
  DocumentPayment,
  MatchedPayment,
  UnmatchedPayment,
} from './interfaces';

// ==========================================
// Respuesta de la IA
// ==========================================

interface AITransactionMatch {
  transactionIndex: number;
  matchedPaymentId: string | null;
  confidenceScore: number;
  matchReasons: string[];
  mismatchReasons: string[];
  alternativeMatches?: Array<{
    paymentId: string;
    confidenceScore: number;
    reason: string;
  }>;
}

interface AIMatchingResponse {
  matches: AITransactionMatch[];
}

@Injectable()
export class MatchingAgentService {
  private readonly logger = new Logger(MatchingAgentService.name);
  private readonly HIGH_CONFIDENCE = 70;

  constructor(private readonly langChainProvider: LangChainProvider) {}

  // ==========================================
  // MÉTODO PRINCIPAL
  // ==========================================

  async execute(input: MatchingAgentInput): Promise<MatchingResult> {
    const startTime = Date.now();
    const { transactions } = input.documentContext;
    const { candidates } = input.paymentContext;

    this.logger.log(
      `🔍 Starting matching: ${transactions.length} transactions vs ${candidates.length} candidates`,
    );

    const humanMessage = this.buildHumanMessage(input);

    const response = await this.langChainProvider
      .getLLM()
      .invoke([new SystemMessage(matchingSystemPrompt), new HumanMessage(humanMessage)]);

    let aiResponse: AIMatchingResponse;

    try {
      let jsonText = response.content.toString();

      jsonText = jsonText
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      aiResponse = JSON.parse(jsonText);
    } catch (error) {
      this.logger.error(`Failed to parse AI response: ${error.message}`);

      aiResponse = {
        matches: transactions.map((_, i) => ({
          transactionIndex: i,
          matchedPaymentId: null,
          confidenceScore: 0,
          matchReasons: [],
          mismatchReasons: ['Error parsing AI response'],
        })),
      };
    }

    const transactionMatches = this.mapAIResponse(aiResponse, input);
    const processingTime = Date.now() - startTime;

    const matched = transactionMatches.filter((t) => t.matches.length > 0).length;
    const highConf = transactionMatches.filter((t) => t.hasHighConfidenceMatch).length;

    this.logger.log(
      `✅ Matching complete: ${matched}/${transactionMatches.length} matched ` +
        `(${highConf} high confidence) in ${processingTime}ms`,
    );

    return {
      transactionMatches,
      summary: {
        totalTransactions: transactionMatches.length,
        matchedTransactions: matched,
        unmatchedTransactions: transactionMatches.length - matched,
        highConfidenceMatches: highConf,
        lowConfidenceMatches: matched - highConf,
      },
      processingTime,
      documentInfo: {
        documentType: input.documentContext.documentType,
        bank: input.documentContext.bank,
        totalAmount: input.documentContext.totalAmount,
      },
    };
  }

  // ==========================================
  // MENSAJE PARA LA IA
  // ==========================================

  private buildHumanMessage(input: MatchingAgentInput): string {
    const txList = input.documentContext.transactions.map((t, i) => ({
      index: i,
      beneficiaryName: t.beneficiaryName,
      accountNumber: t.accountNumber,
      identificationNumber: t.identificationNumber,
      amount: t.amount,
      date: t.date,
      reference: t.reference || null,
      bankDestination: t.bankNameDestination || null,
    }));

    const candidateList = input.paymentContext.candidates.map((c) => ({
      paymentId: c.paymentId,
      serial: c.serial,
      status: c.status,
      beneficiaryName: c.beneficiary.name,
      identificationNumber: c.beneficiary.identificationNumber,
      accountNumber: c.beneficiary.bankingInfo.accountNumber,
      bankName: c.beneficiary.bankingInfo.bankName,
      netPaymentAmount: c.amounts.netPaymentAmount,
      pendingBalance: c.amounts.pendingBalance,
      approvedAmount: c.amounts.approvedAmount,
    }));

    return `## DOCUMENTO BANCARIO

Tipo: ${input.documentContext.documentType}
Banco: ${input.documentContext.bank}
Monto total: $${input.documentContext.totalAmount?.toLocaleString('es-CO') || 0}

## TRANSACCIONES DEL DOCUMENTO (${txList.length})

${JSON.stringify(txList, null, 2)}

## PAGOS CANDIDATOS EN BASE DE DATOS (${candidateList.length})

${JSON.stringify(candidateList, null, 2)}

## INSTRUCCIÓN

Analiza CADA transacción del documento y determina cuál pago candidato corresponde.
Responde con JSON siguiendo el formato especificado en el system prompt.
Un pago solo puede matchear con UNA transacción (sin duplicados).`;
  }

  // ==========================================
  // MAPEAR RESPUESTA IA → INTERFACES
  // ==========================================

  private mapAIResponse(
    aiResponse: AIMatchingResponse,
    input: MatchingAgentInput,
  ): TransactionMatchResult[] {
    const { transactions } = input.documentContext;
    const { candidates } = input.paymentContext;
    const candidateMap = new Map(candidates.map((c) => [c.paymentId, c]));

    return transactions.map((tx, i) => {
      const aiMatch = aiResponse.matches.find((m) => m.transactionIndex === i);

      const documentTransaction = {
        accountNumber: tx.accountNumber,
        identificationNumber: tx.identificationNumber,
        beneficiaryName: tx.beneficiaryName,
        amount: tx.amount,
        date: tx.date,
        reference: tx.reference,
        status: tx.status,
        paymentMethod: tx.paymentMethod,
        paymentForm: tx.paymentForm,
      };

      if (!aiMatch || !aiMatch.matchedPaymentId) {
        return {
          transactionIndex: i,
          documentTransaction,
          matches: [],
          hasHighConfidenceMatch: false,
        };
      }

      const matches: PaymentMatch[] = [];

      // Match principal
      const main = candidateMap.get(aiMatch.matchedPaymentId);

      if (main) {
        matches.push(
          this.toPaymentMatch(
            main,
            aiMatch.confidenceScore,
            aiMatch.matchReasons,
            aiMatch.mismatchReasons,
          ),
        );
      }

      // Alternativos
      for (const alt of aiMatch.alternativeMatches || []) {
        const altCandidate = candidateMap.get(alt.paymentId);

        if (altCandidate) {
          matches.push(this.toPaymentMatch(altCandidate, alt.confidenceScore, [alt.reason], []));
        }
      }

      return {
        transactionIndex: i,
        documentTransaction,
        matches,
        hasHighConfidenceMatch: aiMatch.confidenceScore >= this.HIGH_CONFIDENCE,
      };
    });
  }

  private toPaymentMatch(
    candidate: MatchingAgentInput['paymentContext']['candidates'][0],
    confidenceScore: number,
    matchReasons: string[],
    mismatchReasons: string[],
  ): PaymentMatch {
    return {
      paymentId: candidate.paymentId,
      serial: candidate.serial,
      confidenceScore,
      matchReasons,
      mismatchReasons,
      paymentData: {
        beneficiaryName: candidate.beneficiary.name,
        accountNumber: candidate.beneficiary.bankingInfo.accountNumber,
        identificationNumber: candidate.beneficiary.identificationNumber,
        netPaymentAmount: candidate.amounts.approvedAmount,
        status: candidate.status,
        bankName: candidate.beneficiary.bankingInfo.bankName,
      },
    };
  }

  // ==========================================
  // RESULTADO SIMPLIFICADO
  // ==========================================

  toSimplifiedResult(
    fullResult: MatchingResult,
    documentContext: MatchingAgentInput['documentContext'],
  ): SimplifiedMatchingResult {
    const allPayments: DocumentPayment[] = documentContext.transactions.map((t) => ({
      accountNumber: t.accountNumber,
      identificationNumber: t.identificationNumber,
      beneficiaryName: t.beneficiaryName,
      amount: t.amount,
      date: t.date,
      bankDestination: t.bankNameDestination,
      status: t.status,
      paymentMethod: t.paymentMethod,
      paymentForm: t.paymentForm,
    }));

    const matchedPayments: MatchedPayment[] = [];
    const unmatchedPayments: UnmatchedPayment[] = [];

    fullResult.transactionMatches.forEach((tm) => {
      const docPayment: DocumentPayment = {
        accountNumber: tm.documentTransaction.accountNumber,
        identificationNumber: tm.documentTransaction.identificationNumber,
        beneficiaryName: tm.documentTransaction.beneficiaryName,
        amount: tm.documentTransaction.amount,
        date: tm.documentTransaction.date,
        bankDestination: documentContext.transactions[tm.transactionIndex]?.bankNameDestination,
        status: tm.documentTransaction.status,
        paymentMethod: tm.documentTransaction.paymentMethod,
        paymentForm: tm.documentTransaction.paymentForm,
      };

      if (tm.matches.length > 0) {
        const best = tm.matches[0];

        matchedPayments.push({
          documentPayment: docPayment,
          matchedWith: {
            paymentId: best.paymentId,
            serial: best.serial,
            confidenceScore: best.confidenceScore,
            status: best.paymentData.status,
            amount: best.paymentData.netPaymentAmount,
            bankDestination: best.paymentData.bankName,
            identificationNumber: best.paymentData.identificationNumber,
            beneficiaryName: best.paymentData.beneficiaryName,
          },
          matchReasons: best.matchReasons,
        });
      } else {
        unmatchedPayments.push({
          documentPayment: docPayment,
          reason: 'No matching payment found',
        });
      }
    });

    const ctx = documentContext as any;

    return {
      document: {
        type: fullResult.documentInfo.documentType,
        bank: fullResult.documentInfo.bank,
        period: ctx.period,
        totalAmount: fullResult.documentInfo.totalAmount,
        companyKey: ctx.companyKey,
        processDate: ctx.processDate,
        fileReference: ctx.fileReference,
        product: ctx.product,
        sourceAccount: ctx.sourceAccount,
        fileName: ctx.fileName,
        reportDate: ctx.reportDate,
        totalOrders: ctx.totalOrders,
      },
      allPayments,
      matchedPayments,
      unmatchedPayments,
      summary: {
        totalPayments: fullResult.summary.totalTransactions,
        totalMatched: fullResult.summary.matchedTransactions,
        totalUnmatched: fullResult.summary.unmatchedTransactions,
        highConfidenceMatches: fullResult.summary.highConfidenceMatches,
      },
    };
  }
}
