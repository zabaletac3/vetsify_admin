export interface DocumentContext {
  documentType: 'EXTRACTO_BANCARIO' | 'COMPROBANTE_PAGO' | 'OTRO';
  bank: 'BBVA' | 'BANCO_BOGOTA' | 'BANCOLOMBIA' | 'DAVIVIENDA' | 'OTRO';
  period?: string;
  documentNumber?: string;
  // Campos adicionales detectados en BBVA Detalle Fichero
  companyKey?: string; // Clave Empresa
  processDate?: string; // Fecha de proceso
  fileReference?: string; // Referencia
  product?: string; // Producto
  sourceAccount?: string; // Cuenta de Cargo
  fileName?: string; // Nombre Fichero
  reportDate?: string; // Fecha/Hora del reporte (arriba a la izquierda)
  totalOrders?: number; // Órdenes

  isValid: boolean;
  invalidReasons?: string[];
  metadata: {
    fileFormat: string;
    sizeBytes: number;
    downloadDate: string;
  };
  transactions: Array<{
    accountNumber: string;
    identificationNumber: string;
    bankNameDestination: string;
    beneficiaryName: string;
    paymentMethod: string;
    amount: number;
    date: string;
    reference?: string;
    description?: string;
    status?: string; // AUTORIZADO, RECHAZADO, etc.
    paymentForm?: string; // Abono/Cargo cuenta
  }>;
  documentSummary: string;
  totalAmount: number;
}
