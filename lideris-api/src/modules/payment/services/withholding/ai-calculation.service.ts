import { ChatOpenAI } from '@langchain/openai';
import { Injectable, Logger } from '@nestjs/common';
import { LangChainProvider } from '@shared/providers/lang-chain.provider';
import { OpenRouterLangChainProvider } from '@shared/providers/open-router-lang-chain.provider';
import { SystemMessage, HumanMessage } from 'langchain';
import { WithholdingIcaConcept } from 'src/modules/withholding/schemas/withholding-ica-concept.schema';
import { WithholdingTaxConcept } from 'src/modules/withholding/schemas/withholding-tax-concept.schema';

import {
  WithholdingJobPayload,
  SupplierTaxProfile,
  AIWithholdingResponse,
  WithholdingLineItem,
} from '../../dto/withholding-calculation.dto';

import { buildWithholdingPrompt } from './withholding-prompt-builder';

export type LLMProvider = 'openai' | 'openrouter';

@Injectable()
export class AiCalculationService {
  private readonly logger = new Logger(AiCalculationService.name);

  constructor(
    private readonly openaiProvider: LangChainProvider,
    private readonly openRouterProvider: OpenRouterLangChainProvider,
  ) {}

  /**
   * Llama al LLM con los conceptos candidatos y devuelve la clasificación.
   * Intenta con el provider primario, si falla usa fallback.
   */
  async calculate(
    payload: WithholdingJobPayload,
    supplier: SupplierTaxProfile,
    taxConcepts: WithholdingTaxConcept[],
    icaConcepts: WithholdingIcaConcept[],
    preferredProvider: LLMProvider = 'openai',
  ): Promise<{ result: AIWithholdingResponse; modelUsed: string }> {
    const prompt = buildWithholdingPrompt(payload, supplier, taxConcepts, icaConcepts);

    // Intentar con el provider preferido, fallback al otro
    const providers = this.getProviderOrder(preferredProvider);

    for (const { llm, name } of providers) {
      try {
        this.logger.log(`🧠 Attempting withholding calculation with: ${name}`);

        const response = await this.invokeWithRetry(llm, prompt, 2);
        const parsed = this.parseAndValidate(response, payload);

        this.logger.log(
          `✅ ${name} → ${parsed.retentions.length} retentions, total: $${parsed.totalWithheld.toLocaleString('es-CO')}, confidence: ${parsed.confidence}`,
        );

        return { result: parsed, modelUsed: name };
      } catch (error) {
        this.logger.warn(`⚠️ ${name} failed: ${error.message}`);
        continue;
      }
    }

    // Si ambos fallan, devolver resultado vacío (sin retenciones)
    this.logger.error('🚨 All LLM providers failed — returning empty withholdings');

    return {
      result: {
        retentions: [],
        totalWithheld: 0,
        netPayable: payload.grossAmount,
        confidence: 0,
        warnings: [
          'CALCULATION_FAILED: Todos los proveedores de IA fallaron. Requiere revisión manual.',
        ],
      },
      modelUsed: 'none (fallback)',
    };
  }

  // ─── Internals ───

  private async invokeWithRetry(
    llm: ChatOpenAI,
    prompt: string,
    maxRetries: number,
  ): Promise<string> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await llm.invoke([
          new SystemMessage(
            'Eres un asistente de cálculo tributario colombiano. ' +
              'Responde SOLO con JSON válido. Sin markdown. Sin explicaciones fuera del JSON.',
          ),
          new HumanMessage(prompt),
        ]);

        return typeof response.content === 'string'
          ? response.content
          : JSON.stringify(response.content);
      } catch (error) {
        lastError = error;
        this.logger.warn(`Attempt ${attempt}/${maxRetries} failed: ${error.message}`);

        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 1000 * attempt));
        }
      }
    }

    throw lastError;
  }

  private parseAndValidate(raw: string, payload: WithholdingJobPayload): AIWithholdingResponse {
    // Limpiar respuesta (a veces el LLM envuelve en backticks)
    let cleaned = raw.trim();

    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    }
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.slice(0, -3);
    }

    cleaned = cleaned.trim();

    let parsed: AIWithholdingResponse;

    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new Error(`Invalid JSON from LLM: ${cleaned.slice(0, 200)}...`);
    }

    // Validaciones de seguridad
    if (!Array.isArray(parsed.retentions)) {
      parsed.retentions = [];
    }

    // Recalcular totales (no confiar en la aritmética del LLM)
    parsed.retentions = parsed.retentions.map((r) => this.recalculateLineItem(r));

    parsed.totalWithheld = parsed.retentions.reduce((sum, r) => sum + r.withheldAmount, 0);

    // Redondear a 2 decimales
    parsed.totalWithheld = Math.round(parsed.totalWithheld * 100) / 100;
    parsed.netPayable = Math.round((payload.grossAmount - parsed.totalWithheld) * 100) / 100;

    // Sanity checks
    const warnings = [...(parsed.warnings || [])];

    if (parsed.totalWithheld > payload.grossAmount * 0.5) {
      warnings.push(
        `ALERT: Total retenido ($${parsed.totalWithheld}) supera el 50% del monto bruto. Verificar manualmente.`,
      );
      parsed.confidence = Math.min(parsed.confidence || 0, 0.3);
    }

    if (parsed.totalWithheld < 0) {
      warnings.push('ERROR: Total retenido negativo. Se ajusta a 0.');
      parsed.totalWithheld = 0;
      parsed.netPayable = payload.grossAmount;
    }

    if (parsed.netPayable < 0) {
      warnings.push('ERROR: Neto a pagar negativo. Se ajusta.');
      parsed.netPayable = 0;
    }

    parsed.warnings = warnings;
    parsed.confidence = Math.max(0, Math.min(1, parsed.confidence || 0));

    return parsed;
  }

  /**
   * Recalcula el monto de cada línea para no depender
   * de la aritmética del LLM.
   */
  private recalculateLineItem(item: WithholdingLineItem): WithholdingLineItem {
    let calculated: number;

    if (item.rateUnit === 'per_mil') {
      calculated = item.taxableBase * (item.appliedRate / 1000);
    } else {
      // percentage
      calculated = item.taxableBase * (item.appliedRate / 100);
    }

    calculated = Math.round(calculated * 100) / 100;

    // Si la diferencia con lo que dijo el LLM es > 1 peso, usar nuestro cálculo
    if (Math.abs(calculated - item.withheldAmount) > 1) {
      return { ...item, withheldAmount: calculated };
    }

    return item;
  }

  private getProviderOrder(preferred: LLMProvider) {
    const openai = {
      llm: this.openaiProvider.getLLM(),
      name: 'gpt-4o-mini',
    };
    const openrouter = {
      llm: this.openRouterProvider.getLLM(),
      name: 'nemotron-nano-12b (OpenRouter)',
    };

    return preferred === 'openai' ? [openai, openrouter] : [openrouter, openai];
  }
}
