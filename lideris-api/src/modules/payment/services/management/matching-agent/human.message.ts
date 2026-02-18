// import { MatchingAgentInput } from './interfaces';

// export const buildHumanMessage = (
//   transactionIndex: number,
//   transaction: MatchingAgentInput['documentContext']['transactions'][0],
//   candidates: MatchingAgentInput['paymentContext']['candidates'],
// ): string => {
//   const candidatesInfo = candidates.map((c, idx) => ({
//     index: idx,
//     paymentId: c.paymentId,
//     serial: c.serial,
//     beneficiaryName: c.beneficiary.name,
//     accountNumber: c.matchingHints.normalizedAccountNumber,
//     identificationNumber: c.matchingHints.normalizedIdentificationNumber,
//     amounts: c.matchingHints.matchableAmounts,
//     status: c.status,
//   }));

//   return `## TRANSACCIÓN DEL DOCUMENTO (índice ${transactionIndex})

// - Beneficiario: ${transaction.beneficiaryName}
// - Número de cuenta: ${transaction.accountNumber}
// - NIT/CC: ${transaction.identificationNumber}
// - Monto: $${transaction.amount.toLocaleString('es-CO')}
// - Fecha: ${transaction.date}
// - Referencia: ${transaction.reference || 'N/A'}
// - Descripción: ${transaction.description || 'N/A'}

// ## PAGOS CANDIDATOS (${candidates.length} pagos)

// ${JSON.stringify(candidatesInfo, null, 2)}

// ## INSTRUCCIÓN

// Analiza la transacción del documento y determina cuál de los pagos candidatos corresponde a esta transacción. Responde solo con JSON.`;
// };
