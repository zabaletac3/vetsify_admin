// ==========================================
// MATCHING AGENT INTERFACES
// ==========================================

/**
 * Resultado de matching entre una transacción del documento y pagos candidatos
 */
export interface TransactionMatchResult {
  transactionIndex: number;
  documentTransaction: {
    accountNumber: string;
    identificationNumber: string;
    beneficiaryName: string;
    amount: number;
    date: string;
    reference?: string;
    status?: string;
    paymentMethod?: string;
    paymentForm?: string;
  };
  matches: PaymentMatch[];
  hasHighConfidenceMatch: boolean;
}

export interface PaymentMatch {
  paymentId: string;
  serial: string;
  confidenceScore: number;
  matchReasons: string[];
  mismatchReasons: string[];
  paymentData: {
    beneficiaryName: string;
    accountNumber: string;
    identificationNumber: string;
    netPaymentAmount: number;
    status: string;
    bankName: string;
  };
}

export interface MatchingResult {
  transactionMatches: TransactionMatchResult[];
  summary: {
    totalTransactions: number;
    matchedTransactions: number;
    unmatchedTransactions: number;
    highConfidenceMatches: number;
    lowConfidenceMatches: number;
  };
  processingTime: number;
  documentInfo: {
    documentType: string;
    bank: string;
    totalAmount: number;
  };
}

/**
 * Input para el agente de matching.
 * Simplificado: sin indexes ni matchingHints (la IA maneja la normalización).
 */
export interface MatchingAgentInput {
  documentContext: {
    documentType: string;
    bank: string;
    transactions: Array<{
      accountNumber: string;
      identificationNumber: string;
      bankNameDestination: string;
      beneficiaryName: string;
      amount: number;
      date: string;
      reference?: string;
      description?: string;
      status?: string;
      paymentMethod?: string;
      paymentForm?: string;
    }>;
    totalAmount: number;
    companyKey?: string;
    processDate?: string;
    fileReference?: string;
    product?: string;
    sourceAccount?: string;
    fileName?: string;
    reportDate?: string;
    totalOrders?: number;
  };
  paymentContext: {
    candidates: Array<{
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
    }>;
  };
}

// ==========================================
// SIMPLIFIED RESULT INTERFACES
// ==========================================

export interface DocumentPayment {
  accountNumber: string;
  identificationNumber: string;
  beneficiaryName: string;
  amount: number;
  date: string;
  bankDestination: string;
  status?: string;
  paymentMethod?: string;
  paymentForm?: string;
}

export interface MatchedPayment {
  documentPayment: DocumentPayment;
  matchedWith: {
    paymentId: string;
    serial: string;
    confidenceScore: number;
    status: string;
    amount: number;
    bankDestination: string;
    identificationNumber: string;
    beneficiaryName: string;
  };
  matchReasons?: string[];
}

export interface UnmatchedPayment {
  documentPayment: DocumentPayment;
  reason?: string;
}

export interface SimplifiedMatchingResult {
  document: {
    type: string;
    bank: string;
    period?: string;
    totalAmount: number;
    companyKey?: string;
    processDate?: string;
    fileReference?: string;
    product?: string;
    sourceAccount?: string;
    fileName?: string;
    reportDate?: string;
    totalOrders?: number;
  };
  allPayments: DocumentPayment[];
  matchedPayments: MatchedPayment[];
  unmatchedPayments: UnmatchedPayment[];
  summary: {
    totalPayments: number;
    totalMatched: number;
    totalUnmatched: number;
    highConfidenceMatches: number;
  };
}
