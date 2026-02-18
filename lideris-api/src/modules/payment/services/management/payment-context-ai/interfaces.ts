import { Types } from 'mongoose';

import { PaymentStatus } from '../../../enums/payment.enum';

// ==========================================
// INPUT
// ==========================================

export interface PaymentContextFilters {
  companyId: string;
  lookbackDays?: number;
  maxCandidates?: number;
  supplierId?: string;
  dateRange?: { from?: string; to?: string };
  amountRange?: { min?: number; max?: number };
  currency?: string;
  identificationNumber?: string;
  accountNumber?: string;
  invoiceNumber?: string;
}

// ==========================================
// OUTPUT
// ==========================================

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
    approvedAmount: number;
    pendingBalance: number;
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
