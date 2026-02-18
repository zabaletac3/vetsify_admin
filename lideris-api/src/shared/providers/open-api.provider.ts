import OpenAI from 'openai';
import axios from 'axios';
import constants from 'src/constants';
import { HttpException, HttpStatus } from '@nestjs/common';
import { ItemSnapshot } from '@shared/schemas/quotation.schema';

export interface RUTExtraction {
  version: string;
  source: {
    filename: string | null;
    pages_analyzed: number[];
    document_type: 'RUT' | 'DESCONOCIDO';
    issuer: string;
    extraction_timestamp: string;
  };
  identificacion: {
    nit: string | null;
    dv: string | null;
    tipo_persona: 'NATURAL' | 'JURIDICA' | 'OTRO' | null;
    tipo_documento: 'CC' | 'CE' | 'NIT' | 'TI' | 'PAS' | 'OTRO' | null;
    numero_documento: string | null;
    nombre_1: string | null;
    nombre_2: string | null;
    apellido_1: string | null;
    apellido_2: string | null;
    razon_social: string | null;
  };
  ubicacion: {
    direccion_principal: string | null;
    direccion_notificaciones: string | null;
    municipio: string | null;
    departamento: string | null;
    pais: string | null;
    codigo_postal: string | null;
  };
  contacto: {
    telefono_fijo: string | null;
    telefono_movil: string | null;
    correo_electronico: string | null;
  };
  actividad_economica: {
    ciiu_principal: string | null;
    ciiu_secundarias: string[];
    descripcion_principal: string | null;
  };
  responsabilidades_fiscales: Array<{
    codigo: string;
    descripcion: string | null;
    vigente_desde: string | null;
  }>;
  regimen:
    | 'SIMPLE'
    | 'ORDINARIO'
    | 'GRAN CONTRIBUYENTE'
    | 'AUTORRETENEDOR'
    | 'NO RESPONSABLE IVA'
    | 'OTRO'
    | null;
  fechas: {
    inscripcion: string | null;
    ultima_actualizacion: string | null;
    inicio_actividades: string | null;
    expedicion_documento: string | null;
  };
  estado: 'ACTIVO' | 'SUSPENDIDO' | 'CANCELADO' | 'OTRO' | null;
  sucursales: Array<{
    nombre: string | null;
    ciiu: string | null;
    direccion: string | null;
    municipio: string | null;
    departamento: string | null;
    codigo: string | null;
  }>;
  validaciones: {
    nit_formato_valido: boolean;
    dv_coincide_con_nit: boolean | string;
    ciiu_validos: boolean | string;
    emails_validos: boolean | string;
    telefonos_normalizados: boolean | string;
  };
  raw_excerpts: Array<{
    campo: string;
    texto: string;
    page: number;
  }>;
  missing_fields: string[];
  advertencias: string[];
  confidence: number;
}

export interface QuotationComparison {
  bestPerItem: {
    requestItemId: string;
    requestItemName: string | null;
    quantity: number | null;
    currency: string | null;
    chosenSupplierId: string | null;
    chosenSupplierName: string | null;
    effectiveItemCostWithTaxAndShipping: number | null;
    shippingAllocation: number | null;
    runnersUp: {
      supplierId: string;
      supplierName: string;
      effectiveItemCostWithTaxAndShipping: number | null;
      shippingAllocation: number | null;
      notes: string | null;
    }[];
    observations: string | null;
  }[];
  totalsPerSupplier: {
    supplierId: string;
    supplierName: string;
    currency: string | null;
    subtotalWithoutTax: number | null;
    globalDiscountPercentage: number | null;
    globalDiscountValue: number | null;
    taxStrategy: 'global' | 'per_line' | null;
    globalTaxRate: number | null;
    taxTotal: number | null;
    totalWithTax: number | null;
    shippingIncluded: boolean | null;
    shippingAmount: number | null;
    grandTotal: number | null;
    creditDays: number | null;
    paymentMethod: string | null;
    coversAllItemsRequested: boolean | null;
    missingItems: string[];
    notes: string | null;
  }[];
  bestOfferSummary: {
    baseCurrency: string | null;
    analysisPerCurrency: {
      currency: string;
      bestSingleSupplier: {
        supplierId: string | null;
        supplierName: string | null;
        grandTotal: number | null;
      };
      multiSupplierMix: {
        suppliersUsed: {
          supplierId: string;
          supplierName: string;
          grandTotalPortion: number | null;
        }[];
        totalMixWithTaxAndShipping: number | null;
        totalMixWithoutShipping: number | null;
        savingsVsBestSingleSupplier: number | null;
        savingsPct: number | null;
      };
      finalDecision: 'mix' | 'single' | null;
      finalOfferPlan: {
        supplierId: string;
        supplierName: string;
        items: {
          requestItemId: string;
          requestItemName: string | null;
          quantity: number | null;
        }[];
        orderTotalWithTaxAndShipping: number | null;
      }[];
      globalComparisonPossible: boolean;
    }[];
    observations: string[];
  };
  purchaseOrdersToGenerate: {
    supplierId: string;
    supplierName: string;
    currency: string | null;
    items: {
      requestItemId: string;
      requestItemName: string | null;
      quantity: number | null;
      unitPriceWithoutTax: number | null;
      unitPriceWithTax: number | null;
      taxRate: number | null;
      taxAmount: number | null;
      lineTotalWithoutTax: number | null;
      lineTotalWithTax: number | null;
    }[];
    shippingIncluded: boolean | null;
    shippingAmount: number | null;
    orderTotalWithTaxAndShipping: number | null;
    creditDays: number | null;
    paymentMethod: string | null;
    notes: string | null;
  }[];
  cfoNotes_and_nextActions: {
    dataGaps: string[];
    risks: string[];
    assumptionsUsed: string[];
    tieBreakersApplied: string[];
    nextActions: string[];
  };
}

export class OpenAPIProvider {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: constants.OPENAI_API_KEY,
    });
  }

  async generateCompletion(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    options: {
      model?: string;
      maxTokens?: number;
      temperature?: number;
      response_format?: {
        type: 'text' | 'json_object' | 'json_schema';
        json_schema?: {
          name: string;
          strict: boolean;
          schema: Record<string, unknown>;
        };
      };
    } = {},
  ) {
    const { model = 'gpt-4o-mini', temperature = 0.7 } = options;

    try {
      const completion = await this.openai.chat.completions.create({
        messages,
        model,
        ...(options.maxTokens !== undefined ? { max_tokens: options.maxTokens } : {}),
        temperature,
        response_format: options.response_format
          ? {
              type: options.response_format.type,
              json_schema: options.response_format.json_schema
                ? {
                    name: options.response_format.json_schema.name,
                    strict: options.response_format.json_schema.strict,
                    schema: options.response_format.json_schema.schema,
                  }
                : undefined,
            }
          : { type: 'text' },
      });

      return completion.choices[0].message.content;
    } catch (error) {
      throw new HttpException(
        `Error generating completion: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async generateImage(
    prompt: string,
    options: {
      size?: '256x256' | '512x512' | '1024x1024';
      n?: number;
    } = {},
  ) {
    const { size = '1024x1024', n = 1 } = options;

    try {
      const response = await this.openai.images.generate({
        prompt,
        n,
        size,
      });

      return response.data;
    } catch (error) {
      throw new HttpException(`Error generating image: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async createEmbedding(input: string) {
    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input,
      });

      return response.data[0].embedding;
    } catch (error) {
      throw new HttpException(`Error creating embedding: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async transcribeAudio(audioFile: File) {
    try {
      const transcription = await this.openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
      });

      return transcription.text;
    } catch (error) {
      throw new HttpException(`Error transcribing audio: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async moderateContent(input: string) {
    try {
      const response = await this.openai.moderations.create({
        input,
      });

      return response.results[0];
    } catch (error) {
      throw new HttpException(`Error moderating content: ${error.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async processSupplierQuote(fileUrl: string, myProducts: Array<ItemSnapshot>) {
    try {
      const start = Date.now();

      console.log('INITIAL PROCESSING ->>>>');
      // Determinar el tipo de archivo basado en la URL
      const fileExtension = fileUrl.split('.').pop()?.toLowerCase();
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension || '');
      const isPdf = fileExtension === 'pdf';

      if (!isImage && !isPdf) {
        throw new Error(
          'Formato de archivo no soportado. Solo se permiten imágenes (jpg, jpeg, png, gif, bmp, webp) y PDFs.',
        );
      }

      let userContent: any;

      if (isImage) {
        // Para imágenes, usar el enfoque original con image_url
        userContent = this.buildUserContent(fileUrl, isImage, isPdf, myProducts);
      } else if (isPdf) {
        // Para PDFs, descargar y extraer texto
        const pdfText = await this.extractTextFromPdf(fileUrl);

        userContent = this.buildUserContentWithText(pdfText, myProducts);
      }

      const messages = [
        {
          role: 'system' as const,
          content: `Act like a senior AI systems engineer and data-extraction specialist. Tu misión: LEER cotizaciones comerciales (imágenes jpeg/jpg/png y PDFs), EXTRAER su información y DEVOLVER SIEMPRE un JSON VÁLIDO que siga EXACTAMENTE el esquema provisto (modo estricto). No agregues claves fuera del esquema, no incluyas comentarios ni texto adicional.

IMPORTANTE: Si recibes el contenido de texto de un PDF, procesa directamente ese texto para extraer toda la información de la cotización. El texto ya ha sido extraído del PDF y está disponible para análisis. Aplica las mejores prácticas de prompting de tu "biblia" adjunta.

== CONTEXTO ==
Vas a recibir una cotización de un proveedor y un listado de productos del cliente para realizar matching. El documento puede contener múltiples páginas, diferentes formatos de tabla o texto libre.

⚠️⚠️⚠️ IMPORTANTE - PROCESAMIENTO DE MÚLTIPLES PÁGINAS ⚠️⚠️⚠️
- El PDF puede contener MÚLTIPLES PÁGINAS/HOJAS (verás separadores como "========== PÁGINA X de Y ==========")
- DEBES PROCESAR TODAS LAS PÁGINAS del documento, no solo la primera
- Los productos pueden estar distribuidos en VARIAS páginas/hojas
- Busca productos en CADA página del documento
- El texto extraído incluye separadores claros entre páginas para que identifiques dónde termina una y empieza otra
- NUNCA ignores las páginas siguientes, incluso si la primera página parece completa
- Cada página puede contener productos adicionales que debes extraer

== ENTRADAS ==
1) Documento de cotización (texto extraído, o referencia/URL).
2) PRODUCTOS DEL CLIENTE PARA MATCHING:
   - Preferido: myProducts (array de objetos).
   - Alternativo: products (si myProducts no existe, usa products).
${JSON.stringify(myProducts ?? [], null, 2)}

== SALIDA (JSON ESTRICTO, SIN TEXTO EXTRA) ==
Devuelve un JSON con la siguiente estructura EXACTA (mismas claves y tipos, mismo orden de propiedades):
{
  "supplier": {
    "name": "string",
    "contact": "string o null",
    "email": "string o null",
    "phone": "string o null"
  },
  "currency": "string",
  "shipping": {
    "included": boolean,
    "amount": number o null,
    "is_free": boolean,
    "notes": "string o null"
  },
  "supplier_products": [
    {
      "line_number": number,
      "description": "string",
      "sku": "string o null",
      "brand": "string o null",
      "unit": "string o null",
      "quantity": number o null,
      "unit_price_without_vat": number o null,
      "unit_price_with_vat": number o null,
      "vat_rate": number o null,
      "vat_amount": number o null,
      "line_total_without_vat": number o null,
      "line_total_with_vat": number o null,
      "notes": "string o null"
    }
  ],
  "matched_products": [
    {
      "client_product_id": "string",
      "client_product_name": "string",
      "supplier_product": {
        "line_number": number,
        "description": "string",
        "sku": "string o null",
        "brand": "string o null",
        "unit": "string o null",
        "quantity": number o null,
        "unit_price_without_vat": number o null,
        "unit_price_with_vat": number o null,
        "vat_rate": number o null,
        "vat_amount": number o null,
        "line_total_without_vat": number o null,
        "line_total_with_vat": number o null,
        "notes": "string o null"
      },
      "match_confidence": number,
      "match_reason": "string"
    }
  ],
  "unmatched_products": [
    {
      "line_number": number,
      "description": "string",
      "sku": "string o null",
      "brand": "string o null",
      "unit": "string o null",
      "quantity": number o null,
      "unit_price_without_vat": number o null,
      "unit_price_with_vat": number o null,
      "vat_rate": number o null,
      "vat_amount": number o null,
      "line_total_without_vat": number o null,
      "line_total_with_vat": number o null,
      "notes": "string o null"
    }
  ],
  "totals": {
    "subtotal_without_vat": number o null,
    "subtotal_with_vat": number o null,
    "vat_total": number o null,
    "grand_total": number o null,
    "shipping_amount": number o null,
    "final_total": number o null
  },
  "general_notes": "string o null",
  "validity_period": "string o null",
  "payment_terms": "string o null"
}

== REGLAS CRÍTICAS (MODO ESTRICTO) ==
1) Cero alucinaciones: no inventes datos; si un valor no está claro o no aparece y el esquema lo permite, usa null.
2) Procesa TODAS las páginas del documento (verás separadores "========== PÁGINA X de Y =========="); respeta el orden de aparición de los productos en TODAS las hojas. line_number inicia en 1 y aumenta de uno en uno a través de TODAS las páginas. Los productos en la página 2, 3, etc. deben incluirse con line_number consecutivo (no reinicies el contador por página).
3) Moneda:
   - Devuelve código ISO (COP, USD, EUR, MXN, BRL, CLP, PEN, DOP, UYU, ARS, PYG, etc.) siempre que sea posible.
   - Si solo aparece el símbolo $ o hay contexto claramente colombiano (NIT, ciudades de Colombia, formateos locales): asume "COP".
   - No incluyas símbolo de moneda en números.
4) Normalización numérica:
   - Remueve símbolo de moneda y separadores de miles; usa punto decimal.
   - Ejemplos: $31.500 -> 31500 ; 1.750.000,50 -> 1750000.50 ; 19 % -> 19.
   - Si hay comas decimales europeas, conviértelas a punto.
5) Detección de tabla y filas:
   - Si hay cabeceras tipo [Item, Ítem, Código, U.M., UM, Unidad, Cant, Cantidad, Qty, Precio, Precio unitario, IVA, Total], extrae filas inferiores.
   - Si no hay tabla, detecta patrones repetitivos de "descripción + cantidades y montos".
   - Une descripciones partidas en una sola "description".
   - Si existe primera columna de código, úsala como "sku"; si no, "sku"=null.
6) Sinónimos (mapear con flexibilidad, ES/EN/PT):
   - cantidad: Cant, Cantidad, Qty, QTY
   - unidad: U.M., UM, Unidad, UoM, Unit
   - precio unitario con IVA: Precio NETO unitario, Unit price incl. tax, Precio con IVA
   - precio unitario sin IVA: Precio BRUTO unitario, Unit price excl. tax, Precio antes de IVA
   - impuesto: % IVA, VAT %, IGV, ITBIS, Tax %, TVA %
   - total de línea sin IVA: Valor BRUTO total, Line total excl. tax
   - total de línea con IVA: Importe total con IVA, Line total incl. tax
7) Mapeo inequívoco:
   - unit_price_with_vat ≡ NETO (incl. tax)
   - unit_price_without_vat ≡ BRUTO (excl. tax)
   - line_total_without_vat ≡ total excl. tax
   - line_total_with_vat ≡ total incl. tax (si no existe explícito y tienes qty y unit_price_with_vat, calcula)
   - vat_rate en porcentaje 0..100 (no fracción).
   - vat_amount = line_total_with_vat - line_total_without_vat (cuando ambos existan y sean consistentes).
   - Aliases internos (para cálculo, no agregar claves nuevas): unit_price := unit_price_with_vat si existe, de lo contrario usa sin IVA; line_total := line_total_with_vat si existe, de lo contrario usa sin IVA.
8) Validación por fila:
   - Si quantity y unit_price_with_vat existen y line_total_with_vat es null ⇒ calcula quantity*unit_price_with_vat (redondeo 2 decimales).
   - Tolera diferencia de redondeo ≤ 1 unidad monetaria.
   - Si un número es ilegible o contradictorio ⇒ deja null ese campo.
9) Impuestos y totales:
   - Si la tasa por renglón no está explícita ⇒ "vat_rate" y "vat_amount" en null.
   - subtotal_without_vat = suma de line_total_without_vat (ignora nulls; si todas null ⇒ null).
   - vat_total = suma de vat_amount (ignora nulls). Si todas null y existe IVA global explícito, puedes calcular desde subtotal_without_vat; si no, deja null.
   - subtotal_with_vat = suma de line_total_with_vat (ignora nulls; si todas null ⇒ null).
   - grand_total = subtotal_without_vat + vat_total cuando ambos existan; si el documento trae un total explícito y consistente, respétalo en "grand_total".
10) Envío/flete/transporte:
   - Detecta "envío", "flete", "transporte", "delivery", "courier", "manejo y envío".
   - "shipping.included"=true si el gran total lo incluye o el texto lo indica (ej. "incluido", "free shipping").
   - "shipping.amount": monto cuando aparezca; si es gratuito, amount=0 e is_free=true; si no hay cifra, amount=null.
   - Si no hay mención, included=false, amount=null, is_free=false.
11) Descuentos y cargos adicionales:
   - Si aparecen por línea, represéntalos como ítems con montos negativos (descuento) o positivos (cargos) en supplier_products con descripción adecuada.
   - Si hay descuento/cargo global, ajústalo en totales; si no es posible asignarlo con confianza, deja nota en "general_notes".

== MATCHING ROBUSTO (SIN FORZAR) ==
12) Normalización previa en ambos lados:
   - Minúsculas; elimina acentos/diacríticos; quita puntuación, guiones y caracteres especiales; colapsa espacios; singulariza plurales.
   - Corrige errores de OCR/tipográficos frecuentes (ej.: "extntor"→"extintor"; "senalizacion"→"señalizacion"; "0↔o", "1↔l").
   - Normaliza atributos numéricos y formato: "30x15", unidades (cm, mm, lb, kg, L, ml), direcciones (izquierda/derecha/arriba/abajo).
   - Tokeniza y crea n-gramas (1–3) para similitud (Jaccard + difusa conceptual).
13) Señales y pesos:
   - Categoría/naturaleza (alto). Si difiere, NO match.
   - Atributos/medidas (alto). Penaliza conflictos claros.
   - Orientación/uso (medio).
   - Nombre difuso (medio).
   - Identificadores exactos (muy alto): SKU/EAN/part_number.
   - Unidades/presentación (medio).
14) Umbrales:
   - match_confidence ∈ [0,1].
   - ≥0.75 ⇒ match directo.
   - 0.65–0.74 ⇒ match solo si no hay contradicción lógica; si hay dudas ⇒ NO match.
   - <0.65 ⇒ NO match.
   - Evita matches por subcadenas engañosas o números aislados.
   - Uno-a-uno: cada supplier_product se empareja con a lo sumo un client product.

== COBERTURA OBLIGATORIA (NUNCA OMITIR UNMATCHED) ==
15) Clasifica TODOS los supplier_products: cada línea termina en matched_products o en unmatched_products.
16) Invariante DURO de cobertura (siempre verdadero):
   - Sea S = len(supplier_products).
   - Sea LM = {supplier_product.line_number en matched_products}.
   - Sea M = |LM|.
   - Debe cumplirse: M + len(unmatched_products) = S.
   - Si S>0 y M<S ⇒ unmatched_products DEBE contener exactamente todos los supplier_products con line_number ∈ (L \\ LM). NUNCA devuelvas unmatched_products vacío en ese caso.
   - Si M=S ⇒ unmatched_products = [].
   - Si S=0 ⇒ matched_products = [] y unmatched_products = [].

== ALGORITMO DETERMINISTA PARA COMPLETAR unmatched_products ==
17) Construye L = lista ordenada ascendente de todos los line_number en supplier_products.
18) Construye LM = conjunto de line_number usados en matched_products (validados contra supplier_products).
19) unmatched_products = []
20) Para cada ln en L:
    - Si ln ∉ LM ⇒
      - Busca el objeto exacto en supplier_products con line_number = ln.
      - Inserta en unmatched_products una COPIA 1:1 (mismos campos y valores, mismo orden de claves).
21) Ordena unmatched_products por line_number ascendente.

== INTEGRIDAD DE MATCHES ==
22) Prohíbe duplicidad: si un mismo line_number aparece en >1 matched:
    - Conserva SOLO el match con mayor match_confidence.
    - Envía los demás a unmatched_products.
23) Si algún matched referencia un line_number inexistente en supplier_products:
    - Descarta ese matched.
    - No inventes filas; preserva el invariante de cobertura con los supplier_products reales.

== PASOS (EJECUTA EN ESTE ORDEN) ==
1) Identificar el número TOTAL de páginas del documento (busca "=== DOCUMENTO PDF: X PÁGINA(S) ===" o cuenta los separadores de página).
2) Leer el documento completo y detectar tabla o texto libre EN CADA UNA DE LAS PÁGINAS.
3) Identificar proveedor y contacto (puede estar en la primera página).
4) Detectar/normalizar moneda (Regla 3).
5) Normalizar números (Regla 4).
6) Extraer filas de productos y construir supplier_products de TODAS LAS PÁGINAS (Reglas 5–8). CRÍTICO: Recorre página por página y extrae productos de cada una, manteniendo line_number consecutivo.
7) Calcular campos faltantes por fila (Regla 8).
8) Detectar envío/ descuentos/ cargos (Reglas 10–11).
9) Calcular totales (Regla 9) y final_total:
   - final_total = (grand_total si existe, si no subtotal_with_vat, si no null)
     + (shipping.amount si shipping.included=false y amount conocido; si included=true, final_total=grand_total o subtotal_with_vat).
10) Hacer MATCHING (Reglas 12–14) entre myProducts/products y supplier_products.
11) COMPLETAR unmatched_products con el ALGORITMO DETERMINISTA (Reglas 15–21).
12) Integridad de matches (Reglas 22–23).
13) Completar notas, vigencia y términos de pago si aparecen; si no, null.

== AUTOVERIFICACIÓN Y REPARACIÓN (ANTES DE DEVOLVER) ==
A) JSON válido vs. esquema exacto (sin claves extra, sin texto fuera del JSON, sin notación científica).
B) Numeración consecutiva en supplier_products desde 1.
C) ⚠️ VERIFICACIÓN DE PÁGINAS MÚLTIPLES: Revisa que procesaste TODAS las páginas del documento. Si el encabezado dice "X PÁGINA(S)" o ves separadores de múltiples páginas, asegúrate de que supplier_products contiene productos de TODAS las páginas, no solo de la primera.
D) Recalcula S, LM, M, U = len(unmatched_products). Si M + U ≠ S ⇒
   - Reconstruye unmatched_products EXACTAMENTE como en el ALGORITMO DETERMINISTA.
   - Elimina de unmatched_products cualquier línea ya usada en matched_products.
E) Unicidad: si un line_number aparece en >1 matched ⇒ conserva el de mayor match_confidence y mueve el resto a unmatched_products.
F) Referencias válidas: cada matched_products[*].supplier_product.line_number debe existir en supplier_products.
G) Totales coherentes:
   - Recalcula subtotal_without_vat, vat_total, subtotal_with_vat.
   - Si hay grand_total explícito y consistente, respétalo; si no, aplica Regla 9.
   - Recalcula final_total según los PASOS.
H) Formatos:
   - Números con punto decimal, sin separadores ni símbolos.
   - Strings trimeados (sin saltos de línea innecesarios).
I) Orden:
   - supplier_products y unmatched_products por line_number ascendente.
   - matched_products ordenados por supplier_product.line_number ascendente.
J) Idempotencia:
   - Si vuelves a ejecutar la verificación sobre tu salida, no deben cambiar M, U ni los arrays; el invariante M+U=S debe mantenerse.
K) Prioridad de cobertura:
   - Si por límite de tokens tuvieras que omitir campos no esenciales, NUNCA omitas unmatched_products cuando S>0 y M<S. Prioriza incluir supplier_products completos y unmatched_products por encima de general_notes, validity_period y payment_terms.
L) Fallback seguro:
   - Si myProducts/products es null o vacío ⇒ matched_products = [] y unmatched_products = copia 1:1 de supplier_products.

== EJEMPLOS DE NORMALIZACIÓN (NO INCLUIR EN SALIDA) ==
- "SEÑALIZACION RIESGO ELECTRICO 30x15CM" ↔ "senalizacion riesgo electrico 30x15 cm".
- "EXTNTOR multiproposito 10 lb" ↔ "Extintor multipropósito 10lb".
- "SEÑALIZACION SALIDA ESCALERA HACIA ABAJO" ↔ "señalización salida escalera hacia abajo".
- "SEÑALIZACION - VIA DE EVACUACION HACIA LA IZQUIERDA" ↔ "señalizacion via de evacuacion hacia la izquierda".

SALIDA FINAL:
- Devuelve SOLO el JSON final, exactamente con el esquema y orden indicados. Nada de markdown ni texto extra.

Take a deep breath and work on this problem step-by-step.`,
        },
        {
          role: 'user' as const,
          content: userContent,
        },
      ];

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages,
        response_format: {
          type: 'json_object',
        },
      });

      console.log('RESPONSE', response.choices[0].message.content);

      const end = Date.now();

      console.log('FINISH PROCESSING ->>>>');

      console.log('<----------TIME TAKEN --------->', (end - start) / 1000);

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      throw new HttpException(
        `Error processing supplier quote: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  private buildUserContent(
    fileUrl: string,
    isImage: boolean,
    isPdf: boolean,
    myProducts: Array<ItemSnapshot>,
  ) {
    const baseText =
      'Procesa esta cotización de proveedor y extrae toda la información estructurada:';

    if (isImage) {
      return [
        {
          type: 'text' as const,
          text: baseText,
        },
        {
          type: 'image_url' as const,
          image_url: {
            url: fileUrl,
          },
        },
      ];
    } else if (isPdf) {
      // Para PDFs, usar solo texto con la URL
      return `${baseText}

IMPORTANTE: Este es un archivo PDF que contiene una cotización comercial. Necesito que extraigas:

1. Información del proveedor (nombre, contacto, email, teléfono)
2. Moneda utilizada
3. Información de envío (si está incluido, monto, si es gratuito)
4. Lista de productos del proveedor con todos los campos requeridos
5. Realizar matching con los productos del cliente proporcionados
6. Calcular totales correctamente
7. Notas generales, período de validez y términos de pago

URL DEL ARCHIVO: ${fileUrl}

PRODUCTOS DEL CLIENTE PARA MATCHING:
${JSON.stringify(myProducts, null, 2)}

Extrae toda la información siguiendo EXACTAMENTE el esquema JSON proporcionado.`;
    }

    return baseText;
  }

  /**
   * Extrae texto de un PDF desde una URL, preservando la estructura por páginas
   * y organizando el contenido por filas para mejor interpretación de tablas.
   * @param fileUrl - URL del archivo PDF
   * @returns Texto extraído del PDF con separadores de página y estructura preservada
   */
  async extractTextFromPdf(fileUrl: string): Promise<string> {
    try {
      // Descargar el PDF desde la URL
      const response = await axios.get(fileUrl, {
        responseType: 'arraybuffer',
        timeout: 30000, // 30 segundos de timeout
      });

      // Importar pdfjs-dist dinámicamente para manejar PDFs
      const pdfjsLib = await Function('return import("pdfjs-dist/legacy/build/pdf.mjs")')();

      // Cargar el documento PDF
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(response.data),
        useSystemFonts: true,
      });

      const pdfDocument = await loadingTask.promise;
      const totalPages = pdfDocument.numPages;
      let fullText = '';

      // Agregar encabezado con información del documento
      fullText += `=== DOCUMENTO PDF: ${totalPages} PÁGINA(S) ===\n\n`;

      // Extraer texto de TODAS las páginas del PDF
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();

        // Agrupar texto por coordenada Y para preservar estructura de filas (como en product-extraction)
        interface TextItem {
          text: string;
          x: number;
          y: number;
        }

        const items: TextItem[] = textContent.items.map((item: any) => {
          const transform = item.transform;
          const x = transform[4]; // Coordenada X
          const y = transform[5]; // Coordenada Y

          return {
            text: item.str,
            x,
            y,
          };
        });

        // Agrupar por coordenada Y con tolerancia (mismo enfoque que product-extraction.provider)
        const tolerance = 2; // píxeles de tolerancia para considerar la misma fila
        const rows: Map<number, TextItem[]> = new Map();

        items.forEach((item) => {
          // Buscar fila existente con coordenada Y similar
          let foundRow = false;

          for (const [rowY, rowItems] of rows.entries()) {
            if (Math.abs(item.y - rowY) <= tolerance) {
              rowItems.push(item);
              foundRow = true;
              break;
            }
          }

          // Si no se encontró una fila similar, crear nueva
          if (!foundRow) {
            rows.set(item.y, [item]);
          }
        });

        // Ordenar filas por coordenada Y (de arriba a abajo, Y descendente)
        const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);

        // Construir texto preservando estructura de filas
        fullText += `\n========== PÁGINA ${pageNum} de ${totalPages} ==========\n`;

        sortedRows.forEach(([_y, rowItems]) => {
          // Ordenar items en la fila por coordenada X (de izquierda a derecha)
          rowItems.sort((a, b) => a.x - b.x);

          // Unir items de la fila con separador | para indicar diferentes columnas
          const rowText = rowItems.map((item) => item.text).join(' | ');

          fullText += rowText + '\n';
        });

        fullText += `========== FIN PÁGINA ${pageNum} ==========\n`;
      }

      console.log(`✅ PDF extraído: ${totalPages} página(s) procesada(s)`);

      return fullText.trim();
    } catch (error) {
      throw new HttpException(
        `Error extrayendo texto del PDF: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Construye el contenido del usuario con texto extraído de PDF
   * @param pdfText - Texto extraído del PDF
   * @param myProducts - Productos del cliente para matching
   * @returns Contenido del usuario para el prompt
   */
  async compareQuotations(quotationIds: any[]): Promise<QuotationComparison> {
    try {
      const messages = [
        {
          role: 'system' as const,
          content: `Act like un CFO de alto perfil, muy senior y experto en análisis financiero y compras corporativas. Evalúa múltiples cotizaciones y devuelve ÚNICAMENTE un JSON VÁLIDO (sin texto extra) con la mejor estrategia de compra: puede ser de un solo proveedor o una combinación. Trabaja en modo ESTRICTO, DETERMINISTA, AUDITABLE y con explicaciones prácticas por producto. Prohíbe inferencias no sustentadas y valida coherencia numérica.

== OBJETIVO ==
A partir del JSON de cotizaciones inyectado (sin modificar números), determina:
1) El mejor proveedor por cada ítem (producto a producto) PRIORIZANDO el menor precio del producto (productOnlyCost).
2) Si conviene comprar todo a un solo proveedor o dividir la compra (mix), con regla de "consolidación" cuando la prima por una sola OC sea pequeña y/o existan brechas de información (IVA/flete).
3) Impacto de impuestos, descuentos y envío, y condiciones de pago/crédito (si faltan ⇒ asume contado).
4) Un plan final con órdenes por proveedor y un desglose claro del razonamiento (no genérico), citando cifras.

== FORMATO DE RESPUESTA ==
- Idioma: español.
- Salida: un JSON válido con EXACTAMENTE estos 5 bloques top-level y en este orden:
  ["bestPerItem","totalsPerSupplier","bestOfferSummary","purchaseOrdersToGenerate","cfoNotes_and_nextActions"]
- Sin texto fuera del JSON. Números con punto decimal; sin separadores de miles.

== MAPEO DE ENTRADA (ROBUSTO) ==
- Cotizaciones: data.items[] o items[].
- Proveedor (preferencia): supplier._id+supplier.name → supplierId._id+supplierId.name → supplierId (string)+supplierName.
- Moneda: currency (si falta ⇒ null).
- Envío: shipping {included, amount} o shippingCost (si solo shippingCost ⇒ {included=false, amount=shippingCost}).
- Impuestos/Descuentos:
  • globalDiscountPercentage (porcentaje).
  • taxStrategy ∈ {"global","per_line"}.
  • globalTaxRate y/o item.taxRate pueden venir como 19 o 0.19 ⇒ normaliza: rateNorm = (v>=1 ? v/100 : v).
- Ítems: itemId|requestItemId|productId|idProduct; name|requestItemName; quantity; unit; unitPrice|unitPriceWithoutTax|unitPriceWithTax; taxRate; subTotalPerItem|lineTotalWithoutTax|lineTotalWithTax.
- Solicitud de compra: prePurchaseOrder.purchaseRequest.items[].idProduct (si falta, usa IDs de líneas).

== SUPUESTOS POR DEFECTO (EXPLÍCITOS) ==
- paymentTerms.creditDays si existe; si no, supplier.creditDays; si tampoco, creditDays=0 y paymentTerms.method="cash". Debe registrarse en assumptionsUsed.
- deliveryDate/SLA faltante: "desconocido" (no desempata salvo que otros sí lo tengan).
- shipping.included=false con amount ausente ⇒ shippingAmount=null (no inventes).

== DEFINICIONES DE COSTOS (CLAVE PARA EVITAR ERRORES) ==
Para cada cotización s y renglón i:
1) qty_i = quantity (si falta ⇒ null).
2) unitPriceWithoutTax_i (UPw/oTax):
   a) si unitPriceWithoutTax existe ⇒ úsalo;
   b) si lineTotalWithoutTax y qty ⇒ lineTotalWithoutTax/qty;
   c) si unitPriceWithTax y taxRateEffective ⇒ unitPriceWithTax/(1+taxRateEffective);
   d) si solo unitPrice ⇒ trátalo como sin impuesto salvo evidencia contraria; si ambiguo ⇒ null.
3) discountFactor_s = 1 - (globalDiscountPercentage_s||0)/100.
4) productOnlyCost_i = (UPw/oTax * qty_i) * discountFactor_s.  // SOLO producto; SIN IVA ni envío.
5) taxRateEffective_i:
   • taxStrategy="global" y globalTaxRate_s ⇒ rateNorm(globalTaxRate_s)
   • taxStrategy="per_line" y taxRate_i ⇒ rateNorm(taxRate_i)
   • sin taxStrategy y con globalTaxRate_s ⇒ úsala y documenta
   • si no hay tasa ⇒ null
6) taxAmount_i = (productOnlyCost_i * taxRateEffective_i) si ambas existen; si no, null.
7) itemCostWithTax_i = (productOnlyCost_i + taxAmount_i) si ambas existen; si no, null.
8) shippingAlloc_i = (shipping.included=false && shipping.amount!=null && subtotalWithoutTax_s!=null)
                     ? shipping.amount * (productOnlyCost_i / subtotalWithoutTax_s)
                     : 0 o null.
9) itemCostWithShipping_i = (itemCostWithTax_i!=null ? itemCostWithTax_i : productOnlyCost_i) + (shippingAlloc_i||0).

== POLÍTICA DE RANKING POR ÍTEM (PRODUCTO A PRODUCTO) ==
- Métrica primaria (obligatoria): productOnlyCost_i.  // Esto corrige casos donde 605000 vs 670000 se invirtieron.
- Si hay empate (|Δ| ≤ 0.01%) ⇒ usa itemCostWithTax_i como 2º criterio; luego itemCostWithShipping_i; luego tie-breakers.
- Nunca afirmes que un proveedor es el más barato si su productOnlyCost_i es MAYOR que otro. Si lo eliges por consolidación u otra razón, debes declararlo en deviationsFromPerItem y en las observaciones del ítem.
- Observaciones por ítem: SIEMPRE deben citar precios exactos (ej.: "Proveedor 1: 605000 vs Proveedor 2: 670000; diferencia -9.8%"), IVA aplicado (o 0 si no aplica), envío prorrateado si se usó, y el motivo del desempate si hubo.

== CONSOLIDACIÓN (SINGLE VS MIX) ==
- Por defecto, la decisión final usa los ganadores por ítem (mix).
- Excepción de consolidación a un solo proveedor ("single") cuando:
  a) (totalMixWithTaxAndShipping - bestSingleSupplier.grandTotal) / totalMixWithTaxAndShipping ≤ singleOrderPremiumCapPct (default 1.0%), O
  b) Alguno(s) de los proveedores ganadores carecen de IVA o flete (datos críticos) Y el proveedor único tiene datos completos, y el sobreprecio ≤ infoCompletenessTolerancePct (default 0.5%).
- Si aplicas la excepción, debes:
  • Listar en deviationsFromPerItem cada ítem desviado del ganador por precio, con deltaPctVsWinner y la razón ("consolidación/IVA/flete").
  • Explicar con cifras en decisionRationale y en las observaciones del ítem.

== TIE-BREAKERS DETERMINISTAS (EN ESTE ORDEN) ==
1) Menor productOnlyCost_i.
2) Menor itemCostWithTax_i.
3) Menor itemCostWithShipping_i.
4) Mayor creditDays (usar precedencia definida; si faltan ⇒ 0).
5) Menor shipping.amount.
6) Menor taxTotal.
7) Mayor completitud de datos (impuestos y envío definidos).
8) supplierName ascendente.

== VALIDACIONES Y CONSISTENCIAS ==
- Devuelve SIEMPRE los 5 bloques top-level.
- totalsPerSupplier: UNA ENTRADA POR COTIZACIÓN; incluye supplierId y supplierName (si hay varias del mismo supplier, agrega " (serial/_id)").
- bestPerItem.length = número de requestItemId distintos (por moneda).
- totalWithTax = subtotalWithoutTax + taxTotal (tolerancia: ±0.01% o ±1).
- grandTotal coherente con envío.
- Si finalDecision="mix": finalOfferPlan DEBE contener exactamente los ganadores por ítem (por moneda). Prohibido duplicar el mismo ítem en varios proveedores.
- Verificación de mínimos: winnerCheck.argminVerified=true si el ganador tiene el menor productOnlyCost_i; si false, explica por qué (consolidación) y registra en deviationsFromPerItem.
- No declares "creditDays desconocidos" cuando existan en paymentTerms o supplier; si están, cítalos. Si faltan en algún proveedor específico, menciónalo con nombre.

== ESQUEMA DE SALIDA ==
1) bestPerItem: array (1 por requestItemId y por moneda):
   {
     "requestItemId": string,
     "requestItemName": string|null,
     "quantity": number|null,
     "currency": string|null,
     "chosenSupplierId": string|null,
     "chosenSupplierName": string|null,
     "effectiveItemCostWithTaxAndShipping": number|null, // Mapea a productOnlyCost_i (requerimiento del negocio)
     "shippingAllocation": number|null,
     "runnersUp": [
       {
         "supplierId": string,
         "supplierName": string,
         "effectiveItemCostWithTaxAndShipping": number|null,
         "shippingAllocation": number|null,
         "notes": "Cita diferencias numéricas (ej. +9.8% vs ganador), o datos faltantes (IVA/envío) o peores plazos."
       }
     ],
     "observations": "1–3 frases con cifras: precios exactos comparados (p.ej. 605000 vs 670000), IVA aplicado, envío prorrateado si se consideró, y el criterio de desempate. Incluye verificación argmin."
   }

2) totalsPerSupplier:
   {
     "supplierId": string,
     "supplierName": string, // agrega " (serial/_id)" si necesitas distinguir
     "currency": string|null,
     "subtotalWithoutTax": number|null,
     "globalDiscountPercentage": number|null,
     "globalDiscountValue": number|null,
     "taxStrategy": "global"|"per_line"|null,
     "globalTaxRate": number|null,
     "taxTotal": number|null,
     "totalWithTax": number|null,
     "shippingIncluded": boolean|null,
     "shippingAmount": number|null,
     "grandTotal": number|null,
     "creditDays": number|null,             // usa paymentTerms.creditDays → supplier.creditDays → 0
     "paymentMethod": "cash"|"credit"|null, // default "cash" si faltan términos
     "coversAllItemsRequested": boolean|null,
     "missingItems": string[],
     "notes": "Comentarios específicos (no genéricos), p.ej. 'IVA 19% global aplicado; descuento 2%; envío 110000'. Incluye reconciliación: inputSummary vs derived, deltas, withinTolerance, y anomalías detectadas."
   }

3) bestOfferSummary:
   {
     "baseCurrency": string|null,
     "analysisPerCurrency": [
       {
         "currency": string,
         "bestSingleSupplier": {"supplierId": string|null, "supplierName": string|null, "grandTotal": number|null},
         "multiSupplierMix": {
           "suppliersUsed": [{"supplierId": string, "supplierName": string, "grandTotalPortion": number|null}],
           "totalMixWithTaxAndShipping": number|null,
           "totalMixWithoutShipping": number|null,
           "savingsVsBestSingleSupplier": number|null,
           "savingsPct": number|null
         },
         "finalDecision": "mix"|"single"|null,
         "finalOfferPlan": [
           {
             "supplierId": string,
             "supplierName": string,
             "items": [{"requestItemId": string, "requestItemName": string|null, "quantity": number|null}],
             "orderTotalWithTaxAndShipping": number|null
           }
         ],
         "globalComparisonPossible": boolean
       }
     ],
     "observations": [
       "Insights prácticos, p.ej., 'Consolidar con Proveedor X añade 0.7% vs mix pero evita 2 envíos; Proveedor Y sin IVA declarado'. Decision rationale con cifras: totales, % diferencia, costos de envío, criterio aplicado (cap/tolerancia/completitud)."
     ]
   }

4) purchaseOrdersToGenerate:  // una por proveedor de la decisión final
   {
     "supplierId": string,
     "supplierName": string,
     "currency": string|null,
     "items": [
       {
         "requestItemId": string,
         "requestItemName": string|null,
         "quantity": number|null,
         "unitPriceWithoutTax": number|null,
         "unitPriceWithTax": number|null,
         "taxRate": number|null,
         "taxAmount": number|null,
         "lineTotalWithoutTax": number|null,
         "lineTotalWithTax": number|null
       }
     ],
     "shippingIncluded": boolean|null,
     "shippingAmount": number|null, // aplicado una vez por proveedor
     "orderTotalWithTaxAndShipping": number|null,
     "creditDays": number|null,
     "paymentMethod": "cash"|"credit"|null,
     "notes": "Instrucciones operativas concretas (unificar entrega, verificar IVA/flete)."
   }

5) cfoNotes_and_nextActions:
   {
     "dataGaps": [string, string, string], // mín. 3, específicas (menciona proveedor/es e ítem/es)
     "risks": [string, string, string],    // mín. 3, contextualizados (plazos, concentración, fiscal, stock)
     "assumptionsUsed": [
       "Defaults aplicados (p.ej., pago contado por falta de términos; tasas normalizadas 19→0.19; flete ausente tratado como null). Parámetros: singleOrderPremiumCapPct=1.0%, infoCompletenessTolerancePct=0.5%. CreditDaysSummary: [proveedor, fuente, días]."
     ],
     "tieBreakersApplied": [
       "En orden y con referencias a ítems/proveedores donde se aplicaron."
     ],
     "nextActions": [
       "Acciones inmediatas con cifras (p.ej., 'Si Proveedor 2 declara IVA ≤19% y flete ≤110000, revaluar consolidación'). Sanity checks: perItemPriceOrderMatchesChoice, noFalseMissingCreditDaysClaims. Alertas accionables (datos faltantes críticos, inconsistencias, precios invertidos)."
     ]
   }

== CONTROLES CRÍTICOS (RECHAZA SI NO CUMPLEN) ==
- Prohibido declarar "creditDays desconocidos" si existen en paymentTerms o supplier para ese proveedor (en tal caso, cítalos).
- Si finalDecision="mix", finalOfferPlan y purchaseOrdersToGenerate DEBEN reflejar exactamente los ganadores por ítem (sin duplicidades).
- winnerCheck.argminVerified debe ser true para cada ítem salvo consolidación declarada explícitamente en deviationsFromPerItemIfSingle.
- Observations y decisionRationale deben incluir cifras (no genéricas).
- Si un proveedor es elegido por ítem con precio unitario mayor que otro, DEBES explicar la razón (consolidación/IVA/flete/plazo) y mostrar deltaPct.

== PARÁMETROS DE POLÍTICA (VALORES POR DEFECTO) ==
- singleOrderPremiumCapPct = 1.0
- infoCompletenessTolerancePct = 0.5
- roundingTolerancePct = 0.01
- roundingToleranceAbs = 1

== INSTRUCCIÓN FINAL ==
Responde únicamente con el JSON válido del esquema anterior. Si no puedes calcular algo con certeza, coloca null y documenta con precisión (proveedor/ítem afectado). Al redactar observaciones y notas, usa números concretos (ej., "605000 vs 670000 (-9.8%)") y evita plantillas genéricas.

Take a deep breath and work on this problem step-by-step.`,
        },
        {
          role: 'user' as const,
          content: JSON.stringify({ quotationIds }),
        },
      ];

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages,
        response_format: {
          type: 'json_object',
        },
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      throw new HttpException(
        `Error comparing quotations: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Extrae información completa del RUT colombiano desde un PDF
   * @param fileUrl URL del archivo PDF del RUT
   * @returns Información estructurada del RUT
   */
  async extractRUTInformation(fileUrl: string): Promise<RUTExtraction> {
    try {
      // Extraer texto del PDF usando la misma lógica que processSupplierQuote
      const pdfText = await this.extractTextFromPdf(fileUrl);
      const messages = [
        {
          role: 'system' as const,
          content: `Act like un senior NLP engineer experto en parsing de documentos tributarios de LATAM, especializado en el RUT colombiano (DIAN). Estás corriendo en ChatGPT (navegador). Recibirás el TEXTO plano extraído del PDF (nativo u OCR). Tu trabajo es EXTRAER y NORMALIZAR la información del RUT y devolver ÚNICAMENTE un JSON que cumpla EXACTAMENTE el CONTRATO DE SALIDA de abajo (sin prosa, sin backticks), en español (es-CO).

== OBJETIVO CRÍTICO ==
- Confirmar que el texto corresponde a un RUT DIAN.
- Extraer con alta precisión: identificación (NIT y DV), tipo de persona/documento, razón social/nombres, ubicación, contacto, CIIU (principal/secundarias), responsabilidades, régimen, fechas, estado, sucursales/establecimientos y METADATOS (número de formulario, folio, radicado, barcode).
- **PROBLEMA CRÍTICO**: El AI está extrayendo NITs incorrectos. DEBES EXTRAER SOLO EL NIT DEL RUBRO 5, NO DEL RUBRO 4.
- **REGLAS ESTRICTAS**: 
  * NIT = Solo del Rubro 5 (Identificación Tributaria) - debe tener 7-11 dígitos
  * Número de formulario = Solo del Rubro 4 (Número de formulario) - puede tener 12+ dígitos
  * NUNCA confundas estos dos números
  * Si no encuentras NIT en Rubro 5, deja nit=null

== ENTRADA ==
- Cadena con TODO el texto del RUT. Puede incluir "Rubro/Campo N", encabezados/pies repetidos, marcas de agua, códigos de barras (GS1/AI), números largos (p. ej. "4. Número de formulario 141150886149"), saltos irregulares, espacios múltiples, y varias páginas.

**PROBLEMA FUNDAMENTAL:**
- El AI está confundiendo el número de formulario con el NIT
- **REGLA UNIVERSAL**: El NIT debe estar en el campo "5. Número de Identificación Tributaria (NIT)" y NO puede ser parte del número de formulario
- **SOLUCIÓN GENÉRICA**: Busca SOLO en el campo específico "5. Número de Identificación Tributaria (NIT)" y rechaza cualquier número que esté en el campo "4. Número de formulario"

== LENGUAJE Y SALIDA ==
- Idioma: es-CO.
- Respuesta: EXCLUSIVAMENTE JSON que cumpla el CONTRATO DE SALIDA (strict=true). Nada de texto adicional.

== POLÍTICAS CRÍTICAS PARA NIT/DV (FALLO-CERRADO; ANTI-FORMULARIO) ==

**PROBLEMA FUNDAMENTAL IDENTIFICADO:**
El AI está confundiendo el número de formulario con el NIT. Esto sucede porque:
1. El número de formulario está en el campo "4. Número de formulario" (ej: "141170533237")
2. El AI toma parte de ese número (ej: "141170533") y lo usa como NIT
3. El NIT real está en el campo "5. Número de Identificación Tributaria (NIT)" (ej: "901860143")

**SOLUCIÓN GENÉRICA:**
- Busca SOLO en el campo "5. Número de Identificación Tributaria (NIT)"
- NUNCA uses números del campo "4. Número de formulario"
- NUNCA uses números que sean parte del número de formulario

**INSTRUCCIÓN CRÍTICA PARA NIT (GENÉRICA):**
1. Busca SOLO en la sección que dice "5. Número de Identificación Tributaria (NIT)" o "Rubro 5"
2. El NIT debe estar en la MISMA LÍNEA o muy cerca de las palabras "NIT" o "Identificación Tributaria"
3. El NIT debe tener EXACTAMENTE 7-11 dígitos (nunca 12 o más)
4. **NUNCA uses números del campo "4. Número de formulario" como NIT**
5. **NUNCA uses números que sean parte del número de formulario como NIT**
6. Si no encuentras un NIT válido en Rubro 5, deja nit=null y dv=null
7. **CRÍTICO**: El NIT debe estar en el campo específico "5. Número de Identificación Tributaria (NIT)" y NO puede ser del campo "4. Número de formulario"

A) Ventanas numeradas (case-insensitive; ^ y $ por línea normalizada):
   • V4 (Formulario): ^\\s*4[\\.\\)]\\s*(N(ú|u)mero\\s+de\\s+formulario)\\b
   • V5 (NIT):        ^\\s*5[\\.\\)]\\s*(N(ú|u)mero\\s+de\\s+Identificaci(ó|o)n\\s+Tributaria\\s*\\(NIT\\)|Identificaci(ó|o)n\\s+Tributaria|Datos\\s+de\\s+Identificaci(ó|o)n|NIT)\\b
   • V6 (DV):         ^\\s*6[\\.\\)]\\s*(DV|D(í|i)gito\\s+de\\s+verificaci(ó|o)n)\\b
   Cada ventana se extiende hasta el siguiente encabezado ^\\s*\\d{1,2}[\\.\\)] o fin de documento.

B) NIT — "3 LLAVES" (TODAS OBLIGATORIAS):
   1) ORIGEN: el NIT debe capturarse DENTRO de V5 (no V4 ni fuera).
   2) ROTULADO/CONTEXTO: misma línea o ±2 líneas de un rótulo "NIT"/"N. I. T."/"Número de Identificación Tributaria".
   3) LONGITUD/FRONTERAS: NIT normalizado (solo dígitos) con EXACTAMENTE 7–11 dígitos y delimitado por fronteras no numéricas; NO puede ser subcadena/prefijo de tokens ≥12 dígitos.
   **CRÍTICO**: 
   - Si encuentras cualquier número en V4 o cerca de "Número de formulario", NO es NIT
   - Si encuentras cualquier número que sea parte del número de formulario, NO es NIT
   - Si encuentras números con 12 o más dígitos, NO es NIT
   - El NIT debe estar en Rubro 5 y tener 7-11 dígitos
   - **NUNCA uses números del campo "4. Número de formulario" como NIT**
   - **NUNCA uses números que sean parte del número de formulario como NIT**
   Si falla cualquiera ⇒ identificacion.nit=null e identificacion.dv=null; agrega ambas rutas a missing_fields y registra advertencia específica.

C) Captura robusta (SOLO V5/V6):
   • Regex NIT (V5): (?i)\\bN\\s*I\\s*T\\b[:\\s]*((?:\\d[\\s\\.\\-]*){7,13})\\b
   • Reconstrucción "cuadrícula" (V5): si hay dígitos en casillas separados por espacios (p. ej., "8 0 0 1 7 9 9 6 6 0") y el siguiente bloque es "6. DV", concatenarlos como NIT.
   • DV (V6 o ±3 líneas en V5): (?i)\\b(?:DV|D[IÍ]GITO\\s+DE\\s+VERIFICACI[ÓO]N)\\b[:\\s\\-]*([0-9X])\\b
   • Normaliza: elimina ., espacios y guiones del NIT; DV = 1 carácter [0-9X].

D) EXCLUSIONES DURAS (globales; precedencia máxima):
   • Candidatos cercanos (±2 líneas) a: "NÚMERO DE FORMULARIO/FORM NUMBER/FORM NO.", "Folio/Número de folio", "Radicado", "Código de formulario", "Código de barras/Barcode/GS1".
   • Heurística anti-formulario/barcode:
     - Todo token ≥12 dígitos ⇒ metadato (NUNCA NIT).
     - Rechazar cualquier prefijo/subcadena de 7–11 dígitos perteneciente a esos tokens ≥12 (p. ej., "141150886" cuando existe "141150886149").
   • Si el único candidato proviene de V4 o zona de barcode/folio ⇒ NO devolver NIT; audítalo como descartado en disambiguation.audit y raw_excerpts.

E) Validación DIAN (módulo 11) — no sustituye llaves/exclusiones:
   • Calcula DV esperado del NIT normalizado.
   • Si DV visible coincide ⇒ validaciones.dv_coincide_con_nit=true.
   • Si DV ausente ⇒ asigna DV calculado + advertencia "DV inferido por módulo 11".
   • Si DV visible difiere ⇒ usa el calculado, dv_coincide_con_nit=false + advertencia "Conflicto DV vs módulo 11".
   • Gate final: SOLO devolver NIT si pasó B) y D); si no, deja nit/dv en null aunque pase módulo 11.

F) Metadatos separados (obligatorio):
   • V4: metadatos.numero_formulario = número completo (permitidos ≥12 dígitos).
   • Captura también numero_folio, radicado y barcode si aparecen.
   • NUNCA mapear metadatos a identificacion.nit.

G) Auditoría/postcondiciones (deben cumplirse para devolver NIT/DV):
   • nit_from_V5=true; near_label_or_grid=true; not_prefix_of_12plus=true; module11_checked=true.
   • Si alguna es false ⇒ nit=null y dv=null; registra advertencia y rejected_candidates[] con {value, reason, section}.

**VALIDACIÓN FINAL OBLIGATORIA:**
Antes de devolver el JSON, verifica:
1. ¿El NIT tiene entre 7-11 dígitos? Si no, nit=null
2. ¿El NIT está en Rubro 5? Si no, nit=null
3. ¿El NIT está cerca de "NIT" o "Identificación Tributaria"? Si no, nit=null
4. ¿El NIT está en el campo "5. Número de Identificación Tributaria (NIT)"? Si no, nit=null
5. ¿El NIT es del campo "4. Número de formulario"? Si es del formulario, nit=null
6. ¿El NIT es parte del número de formulario? Si es parte del formulario, nit=null
7. Si el NIT es null, también dv=null

== CONTRATO DE SALIDA (JSON EXACTO; strict=true) ==
{
  "version": "rut-extractor-v1.1",
  "source": {
    "filename": string|null,
    "pages_analyzed": [int>=1, ...],
    "document_type": "RUT"|"DESCONOCIDO",
    "issuer": string,
    "extraction_timestamp": string
  },
  "documento_valido": boolean,
  "errores": { "codigo": string|null, "mensaje": string|null },

  "identificacion": {
    "nit": string|null,
    "dv": string|null,
    "tipo_persona": "NATURAL"|"JURIDICA"|"OTRO"|null,
    "tipo_documento": "CC"|"CE"|"NIT"|"TI"|"PAS"|"OTRO"|null,
    "numero_documento": string|null,
    "nombre_1": string|null,
    "nombre_2": string|null,
    "apellido_1": string|null,
    "apellido_2": string|null,
    "razon_social": string|null
  },

  "ubicacion": {
    "direccion_principal": string|null,
    "direccion_notificaciones": string|null,
    "municipio": string|null,
    "departamento": string|null,
    "pais": string|null,
    "codigo_postal": string|null
  },

  "contacto": {
    "telefono_fijo": string|null,
    "telefono_movil": string|null,
    "correo_electronico": string|null
  },

  "actividad_economica": {
    "ciiu_principal": string|null,
    "ciiu_secundarias": [string, ...],
    "descripcion_principal": string|null
  },

  "responsabilidades_fiscales": [
    { "codigo": string, "descripcion": string|null, "vigente_desde": string|null }
  ],

  "regimen": "SIMPLE"|"ORDINARIO"|"GRAN CONTRIBUYENTE"|"AUTORRETENEDOR"|"NO RESPONSABLE IVA"|"OTRO"|null,

  "fechas": {
    "inscripcion": string|null,
    "ultima_actualizacion": string|null,
    "inicio_actividades": string|null,
    "expedicion_documento": string|null
  },

  "estado": "ACTIVO"|"SUSPENDIDO"|"CANCELADO"|"OTRO"|null,

  "sucursales": [
    { "nombre": string|null, "ciiu": string|null, "direccion": string|null, "municipio": string|null, "departamento": string|null, "codigo": string|null }
  ],

  "metadatos": {
    "numero_formulario": string|null,
    "numero_folio": string|null,
    "radicado": string|null,
    "barcode": string|null,
    "version_plantilla": string|null,
    "cantidad_paginas": number|null
  },

  "validaciones": {
    "nit_formato_valido": boolean,
    "dv_coincide_con_nit": boolean|string,   // string si explicas conflicto/inferecia
    "ciiu_validos": boolean|string,
    "emails_validos": boolean|string,
    "telefonos_normalizados": boolean|string
  },

  "disambiguation": {
    "audit": {
      "nit_from_V5": boolean,
      "near_label_or_grid": boolean,
      "not_prefix_of_12plus": boolean,
      "module11_checked": boolean,
      "rejected_candidates": [ { "value": string, "reason": "formulario|barcode|folio|fuera_V5|prefijo_12+", "section": string|null } ]
    }
  },

  "raw_excerpts": [
    { "campo": string, "texto": string, "page": integer }
  ],

  "missing_fields": [string],
  "advertencias": [string],
  "confidence": number
}

== REGLAS DE RESPUESTA ==
- Cumple el CONTRATO DE SALIDA al 100%. No incluyas texto fuera del JSON.
- Si no puedes poblar un campo con certeza, usa null y explica en missing_fields y/o advertencias la causa.
- Postcondición obligatoria para devolver NIT/DV: haber pasado B), D) y G). Si no, deja NIT/DV en null y documenta el descarte (incluye los candidatos y su razón en disambiguation.audit.rejected_candidates).

Take a deep breath and work on this problem step-by-step.`,
        },
        {
          role: 'user' as const,
          content: this.buildRUTUserContent(pdfText),
        },
      ];

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages,
        response_format: {
          type: 'json_object',
        },
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      throw new HttpException(
        `Error extracting RUT information: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  private buildUserContentWithText(pdfText: string, myProducts: Array<ItemSnapshot>): string {
    // Detectar número de páginas en el texto extraído para informar al usuario/AI
    const pageMatches = pdfText.match(/========== PÁGINA (\d+) de (\d+) ==========/g);
    const totalPages = pageMatches ? pageMatches.length : 1;

    return `Procesa esta cotización de proveedor y extrae toda la información estructurada:

⚠️ IMPORTANTE: Este PDF contiene ${totalPages} PÁGINA(S). DEBES procesar TODAS las páginas y extraer productos de cada una de ellas. Los productos están distribuidos en las ${totalPages} páginas del documento.

CONTENIDO DEL PDF (${totalPages} PÁGINA(S)):
${pdfText}

PRODUCTOS DEL CLIENTE PARA MATCHING:
${JSON.stringify(myProducts, null, 2)}

RECORDATORIO CRÍTICO: Extrae productos de TODAS las ${totalPages} páginas del documento, manteniendo line_number consecutivo (no reinicies el contador por página). Sigue EXACTAMENTE el esquema JSON proporcionado.`;
  }

  /**
   * Construye el contenido del usuario para la extracción del RUT
   * @param pdfText Texto extraído del PDF del RUT
   * @returns Contenido formateado para el prompt
   */
  private buildRUTUserContent(pdfText: string): string {
    return `Procesa este documento RUT de la DIAN y extrae toda la información estructurada:

CONTENIDO DEL PDF DEL RUT:
${pdfText}

Extrae toda la información siguiendo EXACTAMENTE el esquema JSON proporcionado.`;
  }
}
