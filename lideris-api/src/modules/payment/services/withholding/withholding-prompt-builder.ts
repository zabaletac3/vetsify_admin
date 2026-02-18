import { WithholdingTaxConcept } from 'src/modules/withholding/schemas/withholding-tax-concept.schema';
import { WithholdingIcaConcept } from 'src/modules/withholding/schemas/withholding-ica-concept.schema';

import { SupplierTaxProfile, WithholdingJobPayload } from '../../dto/withholding-calculation.dto';
import { CURRENT_TAX_YEAR, CURRENT_UVT } from '../../constants/withholding';

/**
 * Construye el prompt estructurado para que el LLM clasifique
 * y calcule retenciones. Todo el "conocimiento" viene de la BD,
 * el LLM solo decide cuál aplica y hace aritmética.
 */
export function buildWithholdingPrompt(
  payload: WithholdingJobPayload,
  supplier: SupplierTaxProfile,
  taxConcepts: WithholdingTaxConcept[],
  icaConcepts: WithholdingIcaConcept[],
): string {
  return `Eres un asistente experto en tributación colombiana. Tu tarea es CLASIFICAR y CALCULAR las retenciones que aplican a un pago.

═══ CONTEXTO FISCAL ═══
Año gravable: ${CURRENT_TAX_YEAR}
UVT vigente: $${CURRENT_UVT.toLocaleString('es-CO')}

═══ DATOS DEL PAGO ═══
Monto bruto: $${payload.grossAmount.toLocaleString('es-CO')}
IVA facturado: ${payload.vatAmount ? `$${payload.vatAmount.toLocaleString('es-CO')}` : 'No informado'}
Tipo de operación: ${payload.operationType}
Descripción: "${payload.operationDescription}"

═══ DATOS DEL BENEFICIARIO (PROVEEDOR) ═══
Nombre: ${supplier.name}
NIT/CC: ${supplier.identificationNumber} (${supplier.identificationType})
Tipo persona: ${supplier.personType === 'natural' ? 'Persona Natural' : 'Persona Jurídica'}
Estado declarante: ${mapDeclarantLabel(supplier.declarantStatus)}
Código CIIU: ${supplier.ciiuCode || 'No disponible'}
Municipio: ${supplier.municipality || 'No disponible'}
Departamento: ${supplier.department || 'No disponible'}
Autorretenedor: ${supplier.isSelfRetainer ? 'SÍ — NO aplicar ReteFuente' : 'No'}
Gran contribuyente: ${supplier.isLargeContributor ? 'Sí' : 'No'}
Exento de retención: ${supplier.isRetentionExempt ? 'SÍ — NO aplicar retenciones' : 'No'}

═══ CONCEPTOS CANDIDATOS DE RETEFUENTE / RETEIVA ═══
${formatTaxConcepts(taxConcepts)}

═══ CONCEPTOS CANDIDATOS DE RETEICA ═══
${formatIcaConcepts(icaConcepts)}

═══ REGLAS QUE DEBES SEGUIR ═══

1. RETEFUENTE (Retención en la Fuente - Renta):
   - Solo aplica si el monto bruto >= base mínima del concepto.
   - Selecciona EL CONCEPTO MÁS ESPECÍFICO que aplique (no el genérico si hay uno específico).
   - Si el proveedor es declarante, usa la tarifa de declarante. Si no, la de no declarante.
   - Si el proveedor es autorretenedor, NO apliques ReteFuente.
   - Si el proveedor está exento (régimen simple tributación), NO apliques.
   - La base gravable para ReteFuente es el monto bruto SIN IVA.
   - Cálculo: base_gravable × (tasa / 100).

2. RETEIVA (Retención de IVA):
   - Solo aplica si hay IVA facturado y el monto supera la base mínima.
   - Se retiene el 15% SOBRE EL VALOR DEL IVA (no sobre la base).
   - Cálculo: valor_iva × 0.15.
   - Si no hay IVA informado, NO apliques ReteIVA.

3. RETEICA (Retención de ICA):
   - Solo aplica si hay municipio del proveedor y conceptos ICA disponibles.
   - La tarifa está en POR MIL (‰).
   - Cálculo: base_gravable × (tarifa_por_mil / 1000).
   - La base gravable para ICA es el monto bruto SIN IVA.

4. GENERAL:
   - Solo selecciona conceptos del listado de candidatos proporcionado.
   - Máximo 1 concepto de ReteFuente + 1 de ReteIVA + 1 de ReteICA.
   - Si ningún concepto aplica para algún tipo, no lo incluyas.
   - Si el proveedor es autorretenedor o exento, devuelve array vacío.
   - "confidence" debe ser 0.0–1.0 según qué tan seguro estás de la clasificación.
   - Si hay ambigüedad, baja la confianza y agrega un warning.

═══ FORMATO DE RESPUESTA ═══

Responde ÚNICAMENTE con JSON válido, sin markdown, sin backticks, sin texto adicional:

{
  "retentions": [
    {
      "conceptCode": "CÓDIGO_DEL_CONCEPTO",
      "conceptName": "Nombre del concepto",
      "taxType": "income|vat|ica",
      "taxableBase": 0,
      "appliedRate": 0,
      "rateUnit": "percentage|per_mil",
      "withheldAmount": 0,
      "reasoning": "Breve justificación"
    }
  ],
  "totalWithheld": 0,
  "netPayable": 0,
  "confidence": 0.0,
  "warnings": []
}`;
}

// ─── Formatters ───

function formatTaxConcepts(concepts: WithholdingTaxConcept[]): string {
  if (!concepts.length) return '(Sin conceptos candidatos)';

  return concepts
    .map((c) => {
      const rates = c.rates
        .map(
          (r) =>
            `${r.declarantStatus}→${r.rate}%${r.specialRateType !== 'FLAT' ? ` (${r.specialRateType}: ${r.condition || ''})` : ''}`,
        )
        .join(' | ');

      return [
        `[${c.code}] ${c.name}`,
        `  Tipo: ${c.taxType} | Aplica a: ${c.appliesTo}`,
        `  Base mínima: ${c.minimumBase.uvt} UVT ($${c.minimumBase.value.toLocaleString('es-CO')})`,
        `  Tasas: ${rates}`,
        c.notes ? `  Nota: ${c.notes}` : null,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');
}

function formatIcaConcepts(concepts: WithholdingIcaConcept[]): string {
  if (!concepts.length) return '(Sin conceptos ICA disponibles para este municipio)';

  return concepts
    .map(
      (c) =>
        `[${c.activityCode}] ${c.name} — ${c.ratePerMil}‰ (Sector: ${c.sector})` +
        (c.ciiuCodes?.length ? ` | CIIU: ${c.ciiuCodes.join(', ')}` : ''),
    )
    .join('\n');
}

function mapDeclarantLabel(status: string): string {
  const labels: Record<string, string> = {
    declarant: 'Declarante de renta',
    non_declarant: 'No declarante de renta',
    unknown: 'No determinado (asumir no declarante)',
  };

  return labels[status] || status;
}
