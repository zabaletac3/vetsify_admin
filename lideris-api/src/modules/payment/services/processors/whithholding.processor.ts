import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { Model } from 'mongoose';

import {
  SupplierTaxProfile,
  WithholdingCalculationRecord,
  WithholdingJobPayload,
} from '../../dto/withholding-calculation.dto';
import { PAYMENT_WITHHOLDINGS } from '../../constants/payment-queue';
import { PaymentDocument, PaymentRecords } from '../../schemas/payment.schema';
import { AiCalculationService, LLMProvider } from '../withholding/ai-calculation.service';
import { WithholdingConceptLookupService } from '../withholding/withholding-concept-lookup.service';

@Processor(PAYMENT_WITHHOLDINGS)
export class WithholdingProcessor extends WorkerHost {
  private readonly logger = new Logger(WithholdingProcessor.name);

  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    private readonly lookupService: WithholdingConceptLookupService,
    private readonly aiCalculationService: AiCalculationService,
  ) {
    super();
  }

  async process(job: Job<WithholdingJobPayload>): Promise<void> {
    const payload = job.data;

    this.logger.log(`🔄 Processing withholding calculation for payment: ${payload.paymentId}`);

    try {
      // 1. Obtener perfil tributario del proveedor
      await job.updateProgress(10);
      const supplier = await this.getSupplierTaxProfile(payload.supplierId);

      // Shortcut: si está exento o es autorretenedor, no calcular
      if (supplier.isRetentionExempt || supplier.isSelfRetainer) {
        this.logger.log(
          `⏩ Supplier ${supplier.name} is ${supplier.isRetentionExempt ? 'exempt' : 'self-retainer'} — skipping calculation`,
        );

        await this.saveResult(payload.paymentId, {
          items: [],
          grossAmount: payload.grossAmount,
          totalWithheld: 0,
          netPayable: payload.grossAmount,
          confidence: 1,
          warnings: [
            supplier.isRetentionExempt
              ? 'Proveedor exento de retención (ej: régimen simple tributación)'
              : 'Proveedor es autorretenedor — no se practican retenciones',
          ],
          modelUsed: 'rule-based (no AI needed)',
          calculatedAt: new Date(),
          reviewStatus: 'pending_review',
        });

        return;
      }

      // 2. Buscar conceptos candidatos en BD
      await job.updateProgress(30);
      const [taxConcepts, icaConcepts] = await Promise.all([
        this.lookupService.findTaxConcepts(payload.operationType, supplier, payload.grossAmount),
        this.lookupService.findIcaConcepts(payload.operationType, supplier),
      ]);

      this.logger.debug(`📋 Candidates: ${taxConcepts.length} tax + ${icaConcepts.length} ICA`);

      // Si no hay conceptos candidatos, nada que calcular
      if (taxConcepts.length === 0 && icaConcepts.length === 0) {
        this.logger.warn('⚠️ No candidate concepts found');

        await this.saveResult(payload.paymentId, {
          items: [],
          grossAmount: payload.grossAmount,
          totalWithheld: 0,
          netPayable: payload.grossAmount,
          confidence: 0.5,
          warnings: ['No se encontraron conceptos de retención candidatos para esta operación.'],
          modelUsed: 'none',
          calculatedAt: new Date(),
          reviewStatus: 'pending_review',
        });

        return;
      }

      // 3. Llamar al LLM para clasificar y calcular
      await job.updateProgress(50);

      // Determinar provider preferido (puedes hacer A/B testing aquí)
      const preferredProvider: LLMProvider = this.selectProvider(payload);

      const { result, modelUsed } = await this.aiCalculationService.calculate(
        payload,
        supplier,
        taxConcepts,
        icaConcepts,
        preferredProvider,
      );

      // 4. Guardar resultado en el Payment
      await job.updateProgress(80);

      await this.saveResult(payload.paymentId, {
        items: result.retentions,
        grossAmount: payload.grossAmount,
        totalWithheld: result.totalWithheld,
        netPayable: result.netPayable,
        confidence: result.confidence,
        warnings: result.warnings,
        modelUsed,
        calculatedAt: new Date(),
        reviewStatus: result.confidence >= 0.8 ? 'pending_review' : 'pending_review',
      });

      // 5. Actualizar montos del Payment si la confianza es alta
      if (result.confidence >= 0.8 && result.retentions.length > 0) {
        await this.updatePaymentAmounts(payload.paymentId, result.totalWithheld);
      }

      await job.updateProgress(100);

      this.logger.log(
        `✅ Withholding calculation complete for ${payload.paymentId}: ` +
          `${result.retentions.length} retentions, $${result.totalWithheld.toLocaleString('es-CO')} withheld, ` +
          `confidence: ${result.confidence}, model: ${modelUsed}`,
      );
    } catch (error) {
      this.logger.error(
        `🚨 Withholding calculation failed for ${payload.paymentId}: ${error.message}`,
        error.stack,
      );

      // Guardar el error como warning para revisión manual
      await this.saveResult(payload.paymentId, {
        items: [],
        grossAmount: payload.grossAmount,
        totalWithheld: 0,
        netPayable: payload.grossAmount,
        confidence: 0,
        warnings: [`CALCULATION_ERROR: ${error.message}`],
        modelUsed: 'error',
        calculatedAt: new Date(),
        reviewStatus: 'pending_review',
      });

      throw error; // Re-throw para que BullMQ lo reintente si está configurado
    }
  }

  // ─── Helpers ───

  private async getSupplierTaxProfile(supplierId: string): Promise<SupplierTaxProfile> {
    const supplier = await this.supplierModel
      .findById(supplierId, {
        name: 1,
        identificationNumber: 1,
        typeIdentification: 1,
        ciiuCode: 1,
        personType: 1,
        declarantStatus: 1,
        municipality: 1,
        city: 1,
        department: 1,
        isSelfRetainer: 1,
        isLargeContributor: 1,
        isRetentionExempt: 1,
        taxRegime: 1,
      })
      .lean();

    if (!supplier) {
      throw new Error(`Supplier not found: ${supplierId}`);
    }

    return {
      name: supplier.name,
      identificationNumber: supplier.identificationNumber,
      identificationType: supplier.typeIdentification || 'NIT',
      ciiuCode: (supplier as any).ciiuCode,
      personType: this.inferPersonType(supplier),
      declarantStatus: (supplier as any).declarantStatus || 'unknown',
      municipality: (supplier as any).municipality || (supplier as any).city,
      department: (supplier as any).department,
      isSelfRetainer: (supplier as any).isSelfRetainer || false,
      isLargeContributor: (supplier as any).isLargeContributor || false,
      isRetentionExempt: this.isExempt(supplier),
    };
  }

  private inferPersonType(supplier: any): 'natural' | 'juridica' {
    // Si tiene NIT, es jurídica (generalmente)
    if (supplier.typeIdentification === 'NIT') return 'juridica';
    if (supplier.typeIdentification === 'CC') return 'natural';
    // Inferir por longitud de identificación u otro campo
    if ((supplier as any).personType) return (supplier as any).personType;

    return 'juridica'; // default conservador
  }

  private isExempt(supplier: any): boolean {
    if (supplier.isRetentionExempt) return true;
    // Régimen Simple de Tributación no se le practica retención de renta
    if (supplier.taxRegime === 'simple') return true;

    return false;
  }

  /**
   * Selecciona el provider LLM.
   * Puedes implementar A/B testing aquí basado en el paymentId o companyId.
   */
  private selectProvider(payload: WithholdingJobPayload): LLMProvider {
    // Simple A/B: usar el último caracter del paymentId
    // IDs pares → openai, impares → openrouter
    const lastChar = payload.paymentId.slice(-1);
    const num = parseInt(lastChar, 16);

    return num % 2 === 0 ? 'openai' : 'openrouter';
  }

  private async saveResult(paymentId: string, record: WithholdingCalculationRecord): Promise<void> {
    await this.paymentModel.findByIdAndUpdate(paymentId, {
      $set: {
        withholdingCalculation: record,
      },
    });
  }

  private async updatePaymentAmounts(paymentId: string, totalWithheld: number): Promise<void> {
    const payment = await this.paymentModel.findById(paymentId);

    if (!payment) return;

    const newNet = Math.round((payment.totalInvoiceAmount - totalWithheld) * 100) / 100;

    await this.paymentModel.findByIdAndUpdate(paymentId, {
      $set: {
        'withholdingCalculation.totalWithheld': totalWithheld,
        netPaymentAmount: Math.max(newNet, 0),
      },
    });
  }
}
