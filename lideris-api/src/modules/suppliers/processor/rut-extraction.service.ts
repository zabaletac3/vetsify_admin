import type { PDFParser as PDFParserType } from 'pdf2json';

import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { LangChainProvider } from '@shared/providers/lang-chain.provider';
import { OpenRouterLangChainProvider } from '@shared/providers/open-router-lang-chain.provider';
import { TypeIdentification, TypeSupplier } from '@shared/enum/supplier.enum';
import { ContactInformation } from '@shared/schemas/supplier/supplier-contact-information.schema';
import { firstValueFrom } from 'rxjs';
import * as pdf2jsonModule from 'pdf2json';

import {
  LLMRutResponse,
  RutExtractionResult,
  RutExtraFields,
  RutSchemaFields,
  SupplierSchemaFromRut,
  TaxResponsibility,
} from './rut-extraction.dto';

const PDFParser = ((pdf2jsonModule as unknown as { default?: typeof PDFParserType }).default ??
  pdf2jsonModule) as unknown as typeof PDFParserType;

@Injectable()
export class RutExtractionService {
  private readonly logger = new Logger(RutExtractionService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly openaiProvider: LangChainProvider,
    private readonly openRouterProvider: OpenRouterLangChainProvider,
  ) {}

  async extractFromUrl(rutUrl: string): Promise<RutExtractionResult> {
    const t0 = Date.now();

    this.logger.log(`📄 Extrayendo datos del RUT: ${rutUrl}`);

    // 1. Descargar y validar PDF
    const buffer = await this.fetchPdf(rutUrl);

    this.validatePdf(buffer);
    this.logger.log(`⬇️  PDF descargado en ${Date.now() - t0}ms`);

    // 2. Extraer texto estructurado (y-coordinates) con pdf2json
    const t1 = Date.now();
    const pdfText = await this.extractTextFromPdf(buffer);

    this.logger.log(
      `\n===== TEXTO EXTRAÍDO DEL PDF =====\n${pdfText}\n===================================`,
    );
    this.logger.log(`📝 Texto extraído: ${pdfText.length} chars en ${Date.now() - t1}ms`);

    // 3. Extracción determinista de NIT/DV y responsabilidades (campo 53) desde el texto
    const deterministicNit = this.extractNitAndDvFromPdfText(pdfText);
    const deterministicResponsibilities = this.extractResponsibilitiesFromPdfText(pdfText);

    if (deterministicNit) {
      this.logger.log(
        `📌 NIT/DV determinista: identificationNumber="${deterministicNit.identificationNumber}" verificationDigit="${deterministicNit.verificationDigit}"`,
      );
    }
    if (deterministicResponsibilities?.length) {
      this.logger.log(
        `📌 Responsabilidades deterministas (campo 53): [${deterministicResponsibilities.map((r) => r.code).join(', ')}]`,
      );
    }

    // 4. Agente Extractor sobre texto estructurado (resto de campos)
    const t2 = Date.now();
    const rawResponse = await this.callExtractorAgent(pdfText);

    this.logger.log(`🔍 Extractor completó en ${Date.now() - t2}ms | Total: ${Date.now() - t0}ms`);
    this.logger.log(
      `📋 Extractor RAW — identificationNumber: "${rawResponse.identificationNumber}" | verificationDigit: "${rawResponse.verificationDigit}" | personType: "${rawResponse.personType}" | typeIdentification: "${rawResponse.typeIdentification}"`,
    );

    // 5. Mapear a RutExtractionResult (usa datos deterministas cuando existan)
    return this.mapToResult(rawResponse, rutUrl, {
      deterministicNit,
      deterministicResponsibilities,
    });
  }

  // ─── Extracción de texto del PDF ────────────────────────────────────────

  private async extractTextFromPdf(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const parser = new PDFParser(null, true);

      parser.on('pdfParser_dataReady', (data: any) => {
        const lines: string[] = [];

        for (const page of data.Pages ?? []) {
          // Agrupar textos por fila (posición Y similar)
          const byY = new Map<number, { x: number; text: string }[]>();

          for (const item of page.Texts ?? []) {
            const y = Math.round(item.y * 10) / 10;
            const raw = item.R?.map((r: any) => r.T).join('') ?? '';
            let text: string;

            try {
              text = decodeURIComponent(raw);
            } catch {
              text = raw;
            }
            if (!byY.has(y)) byY.set(y, []);
            byY.get(y)!.push({ x: item.x, text });
          }

          // Ordenar por Y (arriba→abajo) y por X (izquierda→derecha)
          const sortedRows = [...byY.entries()]
            .sort(([ya], [yb]) => ya - yb)
            .map(([y, cols]) => {
              const row = cols
                .sort((a, b) => a.x - b.x)
                .map((c) => c.text)
                .join('  ');

              return `y=${y.toFixed(1)}  ${row}`;
            });

          lines.push(...sortedRows);
        }

        resolve(lines.join('\n'));
      });

      parser.on('pdfParser_dataError', (err: any) => reject(err));

      parser.parseBuffer(buffer);
    });
  }

  // ─── Paso 1: Descargar y validar PDF ────────────────────────────────────

  private async fetchPdf(url: string): Promise<Buffer> {
    const response = await firstValueFrom(
      this.httpService.get(url, { responseType: 'arraybuffer' }),
    );

    return Buffer.from(response.data);
  }

  private validatePdf(buffer: Buffer): void {
    const header = buffer.subarray(0, 5).toString('latin1');

    if (header !== '%PDF-') {
      throw new BadRequestException('El archivo no es un PDF válido.');
    }

    if (buffer.toString('latin1').includes('/Encrypt')) {
      throw new BadRequestException(
        'El PDF tiene contraseña. Por favor sube un RUT sin protección.',
      );
    }
  }

  // ─── Agente Extractor ────────────────────────────────────────────────────

  private async callExtractorAgent(pdfText: string): Promise<LLMRutResponse> {
    const providers = [
      { llm: this.openaiProvider.getLLM(), name: 'gpt-4o-mini' },
      { llm: this.openRouterProvider.getLLM(), name: 'nemotron-nano' },
    ];

    for (const { llm, name } of providers) {
      try {
        this.logger.debug(`🧠 Extractor: intentando con ${name}`);
        const t = Date.now();
        const result = await this.callLLM(llm, pdfText, this.buildExtractorPrompt());

        this.logger.debug(`🧠 ${name} completó en ${Date.now() - t}ms`);

        return result;
      } catch (err) {
        this.logger.warn(`⚠️ ${name} falló: ${err}`);
      }
    }

    this.logger.error('🚨 Extractor: todos los providers fallaron');

    return {
      confidence: 0,
      warnings: ['No se pudo conectar con el servicio de extracción. Completar manualmente.'],
    };
  }

  // ─── Llamada genérica al LLM (texto estructurado) ────────────────────────

  private async callLLM(llm: any, pdfText: string, systemPrompt: string): Promise<LLMRutResponse> {
    const messages = [
      new SystemMessage(systemPrompt),
      new HumanMessage(
        `[===== TEXTO EXTRAÍDO DEL PDF =====]\n${pdfText}\n[===== FIN TEXTO =====]\n\nExtrae identificationNumber (todos los dígitos del NIT/documento), verificationDigit (último dígito de esa secuencia) y el resto de campos siguiendo las instrucciones.`,
      ),
    ];

    const response = await llm.invoke(messages);
    const content = response.content as string;

    return this.parseJSON(content);
  }

  // ─── Extracción determinista NIT/DV desde texto PDF ─────────────────────

  /**
   * Parsea el texto extraído del PDF y obtiene NIT + DV de forma determinista.
   * Busca la etiqueta "5. Número de Identificación Tributaria (NIT)" y la fila
   * siguiente que contenga solo dígitos (y espacios). Esa fila es siempre 9–11
   * dígitos: los últimos 9–10 son el número, el último es el DV.
   * Así evitamos depender del LLM para este campo crítico.
   */
  private extractNitAndDvFromPdfText(
    pdfText: string,
  ): { identificationNumber: string; verificationDigit: string } | null {
    const lines = pdfText.split('\n');
    let afterNitHeader = false;

    for (const line of lines) {
      if (line.includes('5. Número de Identificación Tributaria (NIT)')) {
        afterNitHeader = true;
        continue;
      }
      if (!afterNitHeader) continue;
      if (line.includes('IDENTIFICACIÓN') || line.includes('24. Tipo de contribuyente')) break;

      const contentMatch = line.match(/^y=[\d.]+  (.+)$/);

      if (!contentMatch) continue;

      const content = contentMatch[1];

      if (/[a-zA-Z]/.test(content)) continue;

      const digits = content.replace(/\D/g, '');

      if (digits.length >= 9 && digits.length <= 11) {
        const verificationDigit = digits.slice(-1);
        const identificationNumber = digits.slice(0, -1);

        return { identificationNumber, verificationDigit };
      }
    }

    return null;
  }

  /**
   * Extrae códigos y textos del campo 53 "Responsabilidades, calidades y atributos" de forma determinista.
   * Parsea la línea "53. Código" para los códigos y las líneas siguientes (XX- texto) para las descripciones.
   */
  private static readonly KNOWN_RESPONSIBILITY_CODES = new Set([
    '10',
    '14',
    '20',
    '22',
    '42',
    '47',
    '48',
    '52',
    '55',
  ]);

  private extractResponsibilitiesFromPdfText(pdfText: string): TaxResponsibility[] | null {
    const lines = pdfText.split('\n');
    let codeLineIndex = -1;
    const codes: string[] = [];

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const idx = line.indexOf('53. Código');

      if (idx === -1) continue;

      const afterLabel = line.slice(idx + '53. Código'.length).trim();
      const tokens = afterLabel.split(/\s+/).filter((t) => /^\d+$/.test(t));

      if (tokens.length === 0) continue;

      let i = 0;

      while (i < tokens.length) {
        const t = tokens[i];

        if (t.length === 2) {
          codes.push(t);
          i += 1;
        } else if (t.length === 1) {
          const a = t;
          const next = i + 1 < tokens.length ? tokens[i + 1] : null;

          if (next?.length === 1) {
            const two = a + next;

            if (
              a === '0' ||
              a === '1' ||
              RutExtractionService.KNOWN_RESPONSIBILITY_CODES.has(two)
            ) {
              codes.push(two);
              i += 2;
            } else {
              codes.push('0' + a);
              i += 1;
            }
          } else {
            codes.push('0' + a);
            i += 1;
          }
        } else {
          for (let j = 0; j < t.length; j += 2) codes.push(t.slice(j, j + 2).padStart(2, '0'));
          i += 1;
        }
      }
      codeLineIndex = li;
      break;
    }

    if (codes.length === 0) return null;

    const codeToName = new Map<string, string>();
    const descBlockStart = codeLineIndex >= 0 ? codeLineIndex : 0;
    const descBlockEnd = Math.min(descBlockStart + 15, lines.length);

    for (let li = descBlockStart; li < descBlockEnd; li++) {
      const line = lines[li];
      const matches = line.matchAll(/(\d{2})\s*-\s*([^\d]+?)(?=\s*\d{2}\s*-\s*|$)/g);

      for (const m of matches) {
        const code = m[1];
        const name = m[2].replace(/\s+/g, ' ').trim();

        if (name && !codeToName.has(code)) codeToName.set(code, name);
      }
    }

    return codes.map((code) => ({
      code,
      name: codeToName.get(code),
    }));
  }

  // ─── Paso 3: Mapear a RutExtractionResult ───────────────────────────────

  private mapToResult(
    llm: LLMRutResponse,
    rutUrl: string,
    deterministic?: {
      deterministicNit?: { identificationNumber: string; verificationDigit: string } | null;
      deterministicResponsibilities?: TaxResponsibility[] | null;
    },
  ): RutExtractionResult {
    const contactInformation: ContactInformation[] = [];

    if (llm.email && llm.contactPhone) {
      contactInformation.push({
        area: 'Principal',
        email: llm.email,
        phone: llm.contactPhone,
        address: llm.address,
        city: llm.city,
        isPrimary: true,
      });
    }

    let identificationNumber: string | undefined;
    let verificationDigit: string | undefined;
    let structuralWarnings: string[] = llm.warnings ?? [];

    if (deterministic?.deterministicNit) {
      identificationNumber = deterministic.deterministicNit.identificationNumber;
      verificationDigit = deterministic.deterministicNit.verificationDigit;
    } else {
      const applied = this.applyStructuralRules(
        llm.identificationNumber,
        llm.verificationDigit,
        llm.personType,
        llm.warnings ?? [],
      );

      identificationNumber = applied.identificationNumber;
      verificationDigit = applied.verificationDigit;
      structuralWarnings = applied.warnings;
    }

    const rawResponsibilities = deterministic?.deterministicResponsibilities?.length
      ? deterministic.deterministicResponsibilities
      : this.normalizeTaxResponsibilities(llm.taxResponsibilities);

    const taxResponsibilities = rawResponsibilities ?? [];

    const schemaFields: RutSchemaFields = {
      name: llm.name,
      typeIdentification: this.mapTypeIdentification(llm.typeIdentification),
      identificationNumber,
      verificationDigit,
      address: llm.address,
      city: llm.city,
      contactPhone: llm.contactPhone,
      email: llm.email,
      website: llm.website,
      typeSupplier: this.inferTypeSupplier(llm.personType),
      certificateRUT: rutUrl,
      contactInformation: contactInformation.length ? contactInformation : undefined,
    };

    const responsibilityCodes = taxResponsibilities.map((r) => r.code);
    const taxRegime = this.inferTaxRegime(responsibilityCodes);

    const extraFields: RutExtraFields = {
      personType: llm.personType === 'natural' ? 'natural' : 'juridica',
      department: llm.department,
      municipality: llm.municipality || llm.city,
      primaryActivity: llm.primaryActivity,
      ciiuCode: llm.primaryActivity?.code,
      taxRegime,
      declarantStatus: this.inferDeclarantStatus(responsibilityCodes),
      isSelfRetainer: responsibilityCodes.includes('07'),
      isLargeContributor: responsibilityCodes.includes('13'),
      isRetentionExempt: taxRegime === 'simple',
      taxResponsibilities: taxResponsibilities.length ? taxResponsibilities : undefined,
      rutStatus: llm.rutStatus,
      rutRegistrationDate: llm.rutRegistrationDate,
    };

    this.removeUndefined(schemaFields);
    this.removeUndefined(extraFields);

    const schema: SupplierSchemaFromRut = { ...schemaFields, ...extraFields };

    this.removeUndefined(schema);

    return {
      schema,
      schemaFields,
      extraFields,
      confidence: llm.confidence ?? 0,
      warnings: structuralWarnings,
      extractedAt: new Date(),
    };
  }

  // ─── Validación estructural determinista ────────────────────────────────

  /**
   * Reglas estructurales de documentos colombianos:
   *
   * - NIT (persona jurídica): 9-10 dígitos. El campo 4 (número de formulario)
   *   siempre tiene 12 dígitos — es la confusión más común del LLM.
   *
   * - CC (persona natural): entre 8 y 10 dígitos. El campo 25 son 2 dígitos y no
   *   forman parte del número. Posibles errores del LLM:
   *   - 11 dígitos: a veces envía NIT + DV concatenados (10+1). Si el último
   *     dígito coincide con el DV, se quita el último; no los dos primeros.
   *   - 12 dígitos: campo 25 (2) + CC (10) concatenados → se quitan los 2 primeros.
   *
   * - DV: exactamente 1 dígito. Si tiene más, se toma solo el primero.
   */
  private applyStructuralRules(
    rawId: string | undefined,
    rawDv: string | undefined,
    personType: string | undefined,
    existingWarnings: string[],
  ): {
    identificationNumber: string | undefined;
    verificationDigit: string | undefined;
    warnings: string[];
  } {
    const warnings = [...existingWarnings];
    let identificationNumber = rawId?.replace(/\D/g, '');
    let verificationDigit = rawDv?.replace(/\D/g, '');

    // DV: siempre 1 dígito
    if (verificationDigit && verificationDigit.length > 1) {
      const original = verificationDigit;

      verificationDigit = verificationDigit[0];
      warnings.push(`DV corregido: "${original}" → "${verificationDigit}" (debe ser 1 dígito)`);
      this.logger.warn(`🔧 DV corregido: "${original}" → "${verificationDigit}"`);
    }

    if (!identificationNumber) {
      return { identificationNumber: rawId, verificationDigit, warnings };
    }

    const isNatural = personType === 'natural';
    const isJuridica = personType === 'juridica' || !isNatural;

    // NIT (persona jurídica): campo 4 siempre tiene 12 dígitos
    if (isJuridica) {
      if (identificationNumber.length === 12) {
        warnings.push(
          `identificationNumber "${identificationNumber}" tiene 12 dígitos — es el campo 4 (número de formulario), no el NIT (campo 5). Verificar manualmente.`,
        );
        this.logger.error(
          `🚨 NIT con 12 dígitos ("${identificationNumber}") — probable campo 4. Verificar manualmente.`,
        );
      } else if (identificationNumber.length < 9 || identificationNumber.length > 10) {
        warnings.push(
          `identificationNumber "${identificationNumber}" tiene ${identificationNumber.length} dígitos. El NIT colombiano tiene entre 9 y 10. Verificar manualmente.`,
        );
        this.logger.warn(
          `⚠️ NIT con ${identificationNumber.length} dígitos (esperado: 9-10). Verificar manualmente.`,
        );
      }
    }

    // CC / CE (persona natural): normalizar cuando el LLM envía más de 10 dígitos
    if (isNatural && identificationNumber.length > 10) {
      const original = identificationNumber;
      const len = identificationNumber.length;

      if (len === 11 && verificationDigit && identificationNumber.slice(-1) === verificationDigit) {
        // 11 dígitos y el último es el DV → el LLM incluyó el DV en identificationNumber
        identificationNumber = identificationNumber.slice(0, -1);
        warnings.push(
          `identificationNumber corregido: "${original}" → "${identificationNumber}" (se eliminó el DV que venía concatenado)`,
        );
        this.logger.warn(
          `🔧 CC/CE corregido: "${original}" → "${identificationNumber}" (DV concatenado eliminado)`,
        );
      } else if (len === 12) {
        // 12 dígitos = campo 25 (2) + CC (10) concatenados por el LLM
        identificationNumber = identificationNumber.substring(2);
        warnings.push(
          `identificationNumber corregido: "${original}" → "${identificationNumber}" (se eliminó prefijo del campo 25)`,
        );
        this.logger.warn(
          `🔧 CC/CE corregido: "${original}" → "${identificationNumber}" (prefijo campo 25 eliminado)`,
        );
      }
      // Si tiene 11 pero el último ≠ DV, no asumir: dejar los 11 y el warning de longitud se puede añadir abajo si se desea
    }

    return { identificationNumber, verificationDigit, warnings };
  }

  // ─── Helpers de mapeo ───────────────────────────────────────────────────

  private mapTypeIdentification(value?: string): TypeIdentification | undefined {
    if (!value) return undefined;
    const map: Record<string, TypeIdentification> = {
      nit: TypeIdentification.NIT,
      cc: TypeIdentification.CC,
      passport: TypeIdentification.PASSPORT,
      pasaporte: TypeIdentification.PASSPORT,
      ce: TypeIdentification.FOREIGNER,
      foreigner: TypeIdentification.FOREIGNER,
    };

    return map[value.toLowerCase()];
  }

  private inferTypeSupplier(personType?: string): TypeSupplier | undefined {
    if (!personType) return undefined;

    return personType === 'natural' ? TypeSupplier.NATURAL_PERSON : TypeSupplier.LEGAL_ENTITY;
  }

  private normalizeTaxResponsibilities(
    raw?: string[] | { code: string; name?: string }[],
  ): TaxResponsibility[] | null {
    if (!raw?.length) return null;
    if (typeof raw[0] === 'string')
      return (raw as string[]).map((code) => ({ code, name: undefined }));

    return raw as TaxResponsibility[];
  }

  private inferTaxRegime(
    responsibilities?: string[],
  ): 'ordinary' | 'simple' | 'special' | 'not_applicable' {
    if (!responsibilities?.length) return 'ordinary';
    // Solo 22 y 47 = Régimen SIMPLE de Tributación. 48 = IVA (responsable), NO es SIMPLE.
    if (responsibilities.some((r) => ['22', '47'].includes(r))) return 'simple';

    return 'ordinary';
  }

  private inferDeclarantStatus(
    responsibilities?: string[],
  ): 'declarant' | 'non_declarant' | 'unknown' {
    if (!responsibilities?.length) return 'unknown';

    // 14 = informante de exógena → declarante de renta
    return responsibilities.includes('14') ? 'declarant' : 'non_declarant';
  }

  private removeUndefined(obj: Record<string, any>): void {
    Object.keys(obj).forEach((key) => {
      if (obj[key] === undefined) delete obj[key];
    });
  }

  private parseJSON(content: string): LLMRutResponse {
    const match = content.match(/\{[\s\S]*\}/);

    if (!match) {
      return {
        confidence: 0,
        warnings: ['El modelo no retornó un JSON válido. Revisar manualmente.'],
      };
    }
    try {
      return JSON.parse(match[0]) as LLMRutResponse;
    } catch {
      return {
        confidence: 0,
        warnings: ['Error al parsear la respuesta del modelo. Revisar manualmente.'],
      };
    }
  }

  // ─── Prompt del Extractor ────────────────────────────────────────────────

  private buildExtractorPrompt(): string {
    return `Eres un experto en el RUT (Registro Único Tributario) de la DIAN de Colombia.
Recibirás el texto extraído del PDF con formato por filas: cada línea empieza con "y=X.X" (coordenada vertical) seguido del contenido de esa fila. Las columnas pueden estar separadas por espacios dobles. Usa TODO el texto proporcionado para localizar los campos.

CAMPOS CRÍTICOS — NIT e identificationNumber (TODOS los tipos, incluido persona natural):

1) LOCALIZAR la etiqueta "5. Número de Identificación Tributaria (NIT)" (puede aparecer en la misma línea que "6. DV", "12. Dirección seccional", etc.).

2) La fila o filas INMEDIATAMENTE DEBAJO de esa etiqueta suelen contener SOLO dígitos separados por espacios (a veces una fila con "y=10.8" tipo "Impuestos de Barranquilla", "y=10.9" con un "2", y la fila con todos los dígitos en "y=11.0" o similar). La fila que tiene la SECUENCIA COMPLETA de dígitos (varios números de 1 dígito separados por espacios) es la del NIT.

3) REGLA OBLIGATORIA para identificationNumber y verificationDigit:
   - De esa fila de dígitos, concatena TODOS los dígitos en orden (quitando espacios). Ejemplo: "1  1  4  3  4  5  5  2  4  4  3" → 11 dígitos en total.
   - El ÚLTIMO dígito de esa secuencia es SIEMPRE el DV (verificationDigit). Ejemplo: "3" es el DV.
   - Los dígitos ANTERIORES al último son el identificationNumber COMPLETO. Ejemplo: "1143545244" (10 dígitos para persona natural; 9-10 para jurídica).
   - CRÍTICO para persona natural: el NIT tiene 9 o 10 dígitos + 1 DV. Debes incluir TODOS los dígitos del número, sin omitir ninguno. La secuencia suele ser 10 dígitos + 1 DV = 11 caracteres en la fila.

4) Si la fila del campo 5 no tiene suficientes dígitos o no la encuentras, para persona natural puedes usar el campo 26 "Número de Identificación": está en la línea de "26. Número de Identificación  27. Fecha expedición" y la fila siguiente suele tener "Persona natural..." seguido de "2" (campo 25), "Cédula de Ciudadanía", y luego los dígitos del documento. Toma SOLO los dígitos que correspondan al número de identificación (hasta 10), sin mezclar con la fecha (campo 27). El DV para persona natural también puede estar en la misma fila como último dígito del bloque del NIT en campo 5; si usas campo 26, el DV debe venir del campo 5 si está disponible.

5) NUNCA uses el campo 4 "4. Número de formulario" (12 dígitos) como NIT.

Campo 4 — "4. Número de formulario": 12 dígitos. IGNORAR. No es el NIT.
Campo 24 — "24. Tipo de contribuyente": "Persona jurídica" o "Persona natural".
Campo 25 — "25. Tipo de documento": 2 dígitos (código). No forma parte del identificationNumber.
Campo 35 — "35. Razón social": el nombre en la fila siguiente.

UBICACIÓN: Campo 38 País, 39 Departamento, 40 Ciudad/Municipio, 41 Dirección principal (siguiente fila).
CONTACTO: Campo 42 Correo electrónico, 44 Teléfono 1 (dígitos separados por espacios, unirlos).
ACTIVIDAD: Campo 46 CIIU 4 dígitos (primera fila de dígitos bajo "46. Código"), 47 Fecha inicio (YYYYMMDD → DD/MM/YYYY).
RESPONSABILIDADES (Campo 53): Incluir TODOS los códigos con su texto. En la línea "53. Código" están los dígitos; debajo (ej. "05- Impto. renta...", "48 - Impuesto sobre las ventas - IVA") el texto de cada código. taxResponsibilities debe ser array de objetos con "code" (2 dígitos) y "name" (texto tal cual en el RUT). Código 47 = SIMPLE; 48 = IVA, NO es SIMPLE.

Responde ÚNICAMENTE con este JSON (omite campos vacíos o ilegibles):
    {
    "name": "Razón social o nombre completo",
    "typeIdentification": "'NIT' | 'CC' | 'CE' | 'PASSPORT'",
    "identificationNumber": "dígitos sin espacios",
    "verificationDigit": "un solo dígito",
    "address": "dirección campo 41",
    "city": "ciudad campo 40",
    "department": "departamento campo 39",
    "municipality": "igual que city",
    "contactPhone": "teléfono campo 44 (dígitos unidos sin espacios)",
    "email": "correo campo 42",
    "personType": "'natural' | 'juridica'",
    "primaryActivity": { "code": "CIIU 4 dígitos campo 46", "name": "nombre actividad", "startDate": "DD/MM/YYYY campo 47" },
    "taxResponsibilities": [{"code":"05","name":"Impto. renta y compl. régimen ordinario"},{"code":"48","name":"Impuesto sobre las ventas - IVA"}],
    "rutStatus": "estado del RUT si aparece",
    "rutRegistrationDate": "fecha inscripción DD/MM/YYYY",
    "confidence": 0.0,
    "warnings": ["campos dudosos o ilegibles"]
    }

    Sin texto adicional. Sin bloques markdown.`;
  }
}
