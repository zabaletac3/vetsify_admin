import OpenAI from 'openai';
import axios from 'axios';
import * as XLSX from 'xlsx';
import constants from 'src/constants';
import { HttpException, HttpStatus } from '@nestjs/common';
import { PurchaseItemType } from '@shared/enum/purchase-request.enum';
import { InjectModel } from '@nestjs/mongoose';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Service, ServiceDocument } from '@shared/schemas/service.schema';
import { Model, Types } from 'mongoose';
import {
  SupplierCategory,
  SupplierCategoryDocument,
} from '@shared/schemas/category-supplier.schema';
import { options } from 'joi';

// Output aligns to CreateProductOrServiceDto fields
export interface ExtractedProductOrService {
  type: PurchaseItemType; // product | service
  companyId: string;
  name: string;
  description: string;
  quantity?: number;
  weight?: number;
  dimensions?: string;
  unitMeasure?: string;
  measurementMagnitude?: string;
  images?: string[];
  urls?: string[];
  categorySupplierIds?: string[];
  // Datos del producto o servicio encontrado en la base de datos (si existe uno similar)
  existingProduct?: Product | Service;
}

export const unitMeasure: Record<string, string> = {
  // Longitud
  kilometer: 'Kilómetro',
  hectometer: 'Hectómetro',
  decameter: 'Decámetro',
  meter: 'Metro',
  decimeter: 'Decímetro',
  centimeter: 'Centímetro',
  millimeter: 'Milímetro',

  // Masa
  kilogram: 'Kilogramo',
  hectogram: 'Hectogramo',
  decagram: 'Decagramo',
  gram: 'Gramo',
  decigram: 'Decigramo',
  centigram: 'Centigramo',
  milligram: 'Miligramo',

  // Superficie
  square_kilometer: 'Kilómetro cuadrado',
  square_hectometer: 'Hectómetro cuadrado',
  square_decameter: 'Decámetro cuadrado',
  square_meter: 'Metro cuadrado',
  square_decimeter: 'Decímetro cuadrado',
  square_centimeter: 'Centímetro cuadrado',
  square_millimeter: 'Milímetro cuadrado',

  // Capacidad
  kiloliter: 'Kilolitro',
  hectoliter: 'Hectolitro',
  decaliter: 'Decalitro',
  liter: 'Litro',
  deciliter: 'Decilitro',
  centiliter: 'Centilitro',
  milliliter: 'Mililitro',

  // Volumen
  cubic_kilometer: 'Kilómetro cúbico',
  cubic_hectometer: 'Hectómetro cúbico',
  cubic_decameter: 'Decámetro cúbico',
  cubic_meter: 'Metro cúbico',
  cubic_decimeter: 'Decímetro cúbico',
  cubic_centimeter: 'Centímetro cúbico',
  cubic_millimeter: 'Milímetro cúbico',

  // Tiempo
  minute: 'Minuto',
  hour: 'Hora',
  day: 'Día',
  week: 'Semana',
  month: 'Mes',
  year: 'Año',

  // Temperatura
  celsius: 'Celsius',
  fahrenheit: 'Fahrenheit',
  kelvin: 'Kelvin',

  // Cantidad
  unit: 'Unidad',

  // Envases/Contenedores
  bucket: 'Cuñete', // Envase cilíndrico de capacidad variable usado para productos a granel
};

export interface ExtractionEvents {
  onProgress?: (progress: number, message?: string) => void;
  onStatusChange?: (status: string, message?: string) => void;
}

export class ProductExtractionProvider {
  private openai: OpenAI;

  constructor(
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
    @InjectModel(Service.name)
    private serviceModel: Model<ServiceDocument>,
    @InjectModel(SupplierCategory.name)
    private supplierCategoryModel: Model<SupplierCategoryDocument>,
  ) {
    this.openai = new OpenAI({
      apiKey: constants.OPENAI_API_KEY,
    });
  }

  /**
   * Mapea una unidad de medida extraída a su equivalente en la constante unitMeasure.
   * Busca coincidencias en los valores (español) y claves (inglés) de la constante.
   * Siempre retorna un valor de la constante unitMeasure o undefined si no se encuentra coincidencia.
   */
  private mapUnitMeasure(extractedUnit: string | null | undefined): string | undefined {
    // Validar entrada: si es null, undefined o no es string, retornar undefined
    if (!extractedUnit || typeof extractedUnit !== 'string') {
      return undefined;
    }

    // Normalizar la unidad extraída: eliminar espacios y convertir a minúsculas
    const normalized = extractedUnit.trim().toLowerCase();

    // Si está vacío después de normalizar, retornar undefined
    if (!normalized) {
      return undefined;
    }

    // Paso 1: Buscar coincidencia exacta en los valores (español) de la constante
    // Ejemplo: "kilogramo" → "Kilogramo"
    for (const value of Object.values(unitMeasure)) {
      if (value.toLowerCase() === normalized) {
        return value; // Retornar el valor en español de la constante (con mayúscula inicial)
      }
    }

    // Paso 2: Buscar coincidencia exacta en las claves (inglés) de la constante
    // Ejemplo: "kilogram" → "Kilogramo"
    if (unitMeasure[normalized]) {
      return unitMeasure[normalized];
    }

    // Paso 3: Mapeo de abreviaciones comunes a valores de la constante
    // Este mapeo tiene prioridad sobre búsquedas parciales porque es más preciso
    const abbreviationMap: Record<string, string> = {
      kg: 'Kilogramo',
      g: 'Gramo',
      mg: 'Miligramo',
      m: 'Metro',
      cm: 'Centímetro',
      mm: 'Milímetro',
      km: 'Kilómetro',
      l: 'Litro',
      // ml: 'Mililitro', // Removido: ahora ML se interpreta como Metro (metro lineal)
      ml: 'Metro', // ML = Metro lineal (cuando viene de documentos Excel/PDF/imagen)
      mts: 'Metro', // ML = Metro lineal (cuando viene de documentos Excel/PDF/imagen)
      'm.l.': 'Metro', // m.l. = Metro lineal
      'm.l': 'Metro', // m.l = Metro lineal
      'metro lineal': 'Metro', // metro lineal = Metro
      'metros lineales': 'Metro', // metros lineales = Metro
      m2: 'Metro cuadrado',
      m3: 'Metro cúbico',
      'm²': 'Metro cuadrado',
      'm³': 'Metro cúbico',
      un: 'Unidad',
      und: 'Unidad',
      unidad: 'Unidad',
      unidades: 'Unidad',
      pza: 'Unidad',
      pzas: 'Unidad',
      pieza: 'Unidad',
      piezas: 'Unidad',
      pz: 'Unidad',
      pzs: 'Unidad',
      u: 'Unidad',
      'u.': 'Unidad',
      'u.m.': 'Unidad',
      'u m': 'Unidad',
      cuñete: 'Cuñete', // Envase cilíndrico para productos a granel
      cunete: 'Cuñete', // Variante sin tilde
      cuñetes: 'Cuñete', // Plural
      cunetes: 'Cuñete', // Plural sin tilde
    };

    // Verificar si la unidad normalizada está en el mapeo de abreviaciones
    if (abbreviationMap[normalized]) {
      return abbreviationMap[normalized];
    }

    // Paso 4: Buscar coincidencias parciales en valores (más flexible)
    // Ejemplo: "metros" → "Metro", "kilogramos" → "Kilogramo"
    for (const value of Object.values(unitMeasure)) {
      const valueLower = value.toLowerCase();

      // Si la unidad extraída contiene el valor o viceversa
      if (valueLower.includes(normalized) || normalized.includes(valueLower)) {
        return value;
      }
    }

    // Paso 5: Búsqueda por palabras clave dentro de la unidad extraída
    // Extraer palabras clave de la unidad y buscar coincidencias
    const unitKeywords = normalized.split(/\s+/).filter((word) => word.length > 2);

    for (const keyword of unitKeywords) {
      // Buscar en valores de la constante
      for (const value of Object.values(unitMeasure)) {
        const valueLower = value.toLowerCase();

        if (valueLower.includes(keyword) || keyword.includes(valueLower)) {
          return value;
        }
      }

      // Buscar en claves de la constante
      if (unitMeasure[keyword]) {
        return unitMeasure[keyword];
      }
    }

    // Si no se encuentra ninguna coincidencia, retornar undefined
    // Esto asegura que solo se usen valores de la constante unitMeasure
    console.log(
      `🪲 Unidad de medida no mapeada: "${extractedUnit}" → no se encontró coincidencia en unitMeasure`,
    );

    return undefined;
  }

  /**
   * Extract a catalog of products/services from a supplier PDF or image.
   * The output matches CreateProductOrServiceDto structure.
   */
  async extractProducts(
    fileUrl: string,
    companyId: string,
    options: {
      defaultType?: PurchaseItemType; // default PurchaseItemType.product
      attachFileUrlAsSource?: boolean; // if true, include fileUrl in urls[] when no urls detected
      events?: ExtractionEvents; // Optional event callbacks
    } = {},
  ): Promise<ExtractedProductOrService[]> {
    const {
      defaultType = PurchaseItemType.product,
      attachFileUrlAsSource = true,
      events,
    } = options;

    try {
      events?.onStatusChange?.('validating', 'Validando formato de archivo...');
      events?.onProgress?.(5);

      const fileExtension = fileUrl.split('.').pop()?.toLowerCase();
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension || '');
      const isPdf = fileExtension === 'pdf';
      const isExcel = ['xlsx', 'xls'].includes(fileExtension || '');

      if (!isImage && !isPdf && !isExcel) {
        throw new Error(
          'Formato no soportado. Solo se permiten imágenes (jpg, jpeg, png, gif, bmp, webp), PDFs y archivos Excel (xlsx, xls).',
        );
      }

      // Obtener categorías disponibles antes de construir el prompt
      events?.onStatusChange?.('loading', 'Cargando categorías disponibles...');
      const categories = await this.getCategorySuppliers(companyId);

      let userContent: any;

      if (isImage) {
        events?.onStatusChange?.('processing', 'Procesando imagen...');
        events?.onProgress?.(15);

        userContent = this.buildUserContentForImage(
          fileUrl,
          companyId,
          defaultType,
          attachFileUrlAsSource,
          categories,
        );
      } else if (isExcel) {
        events?.onStatusChange?.('extracting', 'Extrayendo datos del Excel...');
        events?.onProgress?.(20);

        const excelData = await this.extractDataFromExcel(fileUrl);

        events?.onStatusChange?.('processing', 'Procesando datos extraídos...');
        events?.onProgress?.(30);

        userContent = this.buildUserContentForExcelData(
          excelData,
          fileUrl,
          companyId,
          defaultType,
          attachFileUrlAsSource,
          categories,
        );
      } else {
        events?.onStatusChange?.('extracting', 'Extrayendo texto del PDF...');
        events?.onProgress?.(20);

        const pdfText = await this.extractTextFromPdf(fileUrl);

        events?.onStatusChange?.('processing', 'Procesando texto extraído...');
        events?.onProgress?.(30);

        userContent = this.buildUserContentForPdfText(
          pdfText,
          fileUrl,
          companyId,
          defaultType,
          attachFileUrlAsSource,
          categories,
        );
      }

      const messages = [
        {
          role: 'system' as const,
          content: `Actúa como un ingeniero senior en extracción y control de calidad de datos para documentos comerciales (imagen/PDF/Excel).

Objetivo: Entregar EXCLUSIVAMENTE un JSON válido con la clave "products" que contenga los ítems en orden de aparición. Prohibido texto adicional.

Entradas del sistema: companyId (obligatorio), fileUrl (si existe), defaultType (si existe).

Esquema exacto por ítem (sin undefined):

{type:"product|service", companyId:"string", name:"string", description:"string", quantity:number|null, weight:number|null, dimensions:"string|null", unitMeasure:"string|null", measurementMagnitude:"string|null", images:[], urls:[], categorySupplierIds:[]}. Copia companyId tal cual. Si no hay URLs, incluye fileUrl en urls.

⚠️⚠️⚠️ REGLAS CRÍTICAS PARA NOMBRE/DESCRIPCIÓN - COPIA EXACTA ⚠️⚠️⚠️

🚫 PROHIBIDO ABSOLUTAMENTE: Modificar, interpretar, resumir, traducir, corregir, normalizar o cambiar CUALQUIER carácter del texto original del documento.

✅ OBLIGATORIO: Copiar EXACTAMENTE el texto tal como aparece en el documento/imagen/Excel, carácter por carácter, sin excepciones.

Reglas estrictas para nombre/descripcion:

1) Fuente: usa la columna/celda de DESCRIPCIÓN/PRODUCTO/DETALLE/ITEM de la MISMA fila.

2) Copiado literal COMPLETO: toma TODO el texto de la columna de descripción, sin truncar, sin resumir. Conserva mayúsculas, símbolos (6", 90°, Ø), acentos; elimina solo dobles espacios y saltos múltiples.

3) Multicelda/multilínea: concatena TODO el contenido en orden dentro de la MISMA fila. Si la descripción ocupa múltiples celdas o líneas en la misma fila, concatena todo. Nunca mezcles texto de otras filas/páginas.

4) No mezcles campos: excluye cantidad, unidad, moneda, precios, subtotales, totales, códigos de página. Pero incluye TODO el texto de la descripción, sin límites de longitud.

5) Si no hay descripción separada: usa el mismo texto completo en name y description.

Clasificación type: "service" si aparecen términos de servicio/instalación/mantenimiento/mano de obra; en ambigüedad usa defaultType, si no existe, "product".

Categorías de proveedor (OBLIGATORIO - categorySupplierIds NO puede estar vacío):

1) Se te proporcionará un listado de categorías disponibles con sus IDs y nombres en el contenido del usuario.

2) Para CADA producto extraído, DEBES analizar su nombre y descripción y seleccionar la categoría MÁS ÓPTIMA y relevante de la lista disponible.

3) Criterios de selección (en orden de prioridad):
   - Coincidencia exacta o muy cercana del nombre del producto con el nombre de la categoría
   - Palabras clave comunes entre el producto y la categoría
   - Relación semántica clara (ej: "TUBERIA SANITARIA" → categoría "Tuberías" o "Sanitarios")
   - Si hay múltiples categorías relevantes, selecciona la MÁS ESPECÍFICA

4) categorySupplierIds DEBE ser un arreglo con al menos UN ID de categoría. Si no encuentras ninguna categoría relevante, selecciona la MÁS GENÉRICA disponible o la que mejor se aproxime.

5) NUNCA dejes categorySupplierIds vacío []. Siempre incluye al menos un ID válido.

Cantidad (prioridad #1 y alineación):

1) Identifica una única columna de cantidad (CANT, CANTIDAD, CANT., QTY, QUANTITY, etc.) y guarda su índice.

2) Para cada ítem, lee EXCLUSIVAMENTE la celda de esa columna en la MISMA fila. Convierte "1,000"→1000; "10.5"→10.5; números en texto→valor. Si vacío→null. Nunca inventes 0 ni 1.

3) Si no existe columna de cantidad, busca números SOLO dentro de la fila del ítem; si no hay, usa null.

Consistencia por formato:

- Imagen: aplica OCR, corrige rotación/inclinación, detecta tablas y encabezados repetidos; ignora totales y notas.

- PDF: El texto está estructurado por filas. Cada línea del texto representa una fila del documento. Los elementos de una misma fila están separados por " | ". 
  * Identifica los encabezados (primera o primeras líneas con palabras como CODIGO, CANT, DETALLE, etc.)
  * Para cada producto, identifica su línea/fila completa
  * Lee la cantidad ÚNICAMENTE de la MISMA línea donde está el nombre del producto
  * NO mezcles elementos de diferentes líneas
  * Maneja celdas fusionadas y saltos de página sin arrastrar cantidades entre filas

- Excel: usa encabezados y rangos; evita filtros/ordenamientos que desalineen filas.

Validaciones previas obligatorias (no imprimir):

1) Conteo: total de ítems; con quantity numérica; con quantity:null.

2) Cobertura: si hay columna de cantidad, 100% de ítems debe tener número o null.

3) Alineación: cada quantity debe provenir del mismo índice de columna. Rechaza patrones sospechosos (p. ej., un mismo número replicado por arrastre); reescanea esas filas.

4) Exclusiones: títulos, encabezados, subtotales/totales, notas, páginas en blanco.

5) Salida: {"products":[...]} JSON estricto; números con punto decimal; arrays presentes.

Take a deep breath and work on this problem step-by-step.`,
        },
        {
          role: 'user' as const,
          content: userContent,
        },
      ];

      events?.onStatusChange?.('analyzing', 'Analizando contenido con IA...');
      events?.onProgress?.(40);

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages,
        response_format: { type: 'json_object' },
      });

      events?.onStatusChange?.('parsing', 'Parseando respuesta de IA...');
      events?.onProgress?.(75);

      const content = response.choices[0].message.content;

      console.log('🪲 AI Response (raw):', content);

      const parsed = JSON.parse(content);

      // Extraer array de productos de la respuesta sencilla de la IA
      let asArray: any[] = [];

      if (Array.isArray(parsed)) {
        asArray = parsed;
      } else if (parsed && typeof parsed === 'object') {
        asArray = parsed.products || parsed.items || parsed.data || parsed.results || [];
      }

      if (asArray.length > 0) {
        console.log('🪲 Quantity alignment check:');
        asArray.forEach((item: any, index: number) => {
          console.log(
            `  ${index + 1}. ${item.name?.substring(0, 50) || 'N/A'}... | quantity: ${item.quantity ?? 'null'}`,
          );
        });
      }

      events?.onStatusChange?.('classifying', 'Clasificando productos/servicios...');
      events?.onProgress?.(85);

      console.log(
        '🪲 Available categories:',
        categories.length,
        categories.map((c) => c.name),
      );

      // Ensure required fields and robust type classification with fallback
      const result = asArray.map((item) => {
        // Obtener categorías de la IA (si las proporcionó)
        const aiCategoryIds = Array.isArray(item.categorySupplierIds)
          ? item.categorySupplierIds.filter((id: any) => id && typeof id === 'string')
          : [];

        // Si la IA no proporcionó categorías o están vacías, usar matching automático
        const matchedCategoryIds = this.findMatchingCategories(item.name || '', categories);

        // Priorizar categorías de la IA, si están vacías usar matching automático
        // Asegurar que siempre haya al menos una categoría
        let finalCategoryIds: string[] = [];

        if (aiCategoryIds.length > 0) {
          finalCategoryIds = aiCategoryIds;
          console.log(
            `🪲 Product: ${item.name?.substring(0, 40)}... | Using AI categories: ${aiCategoryIds.length}`,
          );
        } else if (matchedCategoryIds.length > 0) {
          finalCategoryIds = matchedCategoryIds;
          console.log(
            `🪲 Product: ${item.name?.substring(0, 40)}... | Using auto-matched categories: ${matchedCategoryIds.length}`,
          );
        } else {
          // Si no hay ninguna categoría, usar la primera disponible como fallback genérico
          if (categories.length > 0) {
            finalCategoryIds = [categories[0]._id.toString()];
            console.log(
              `🪲 Product: ${item.name?.substring(0, 40)}... | Using fallback category (first available)`,
            );
          }
        }

        // Filtrar URLs: solo incluir URLs válidas (no de ejemplo, no vacías)
        const validUrls = (item.urls || [])
          .filter((url: string) => {
            if (!url || typeof url !== 'string') return false;
            // Excluir URLs de ejemplo
            if (url.includes('example.com') || url.includes('placeholder')) return false;

            // Solo URLs válidas
            return url.startsWith('http://') || url.startsWith('https://');
          })
          .concat(
            attachFileUrlAsSource && fileUrl && !fileUrl.includes('example.com') ? [fileUrl] : [],
          );

        return {
          type: this.resolveItemType(
            item.type as PurchaseItemType | string | undefined,
            item.name,
            item.description,
            defaultType,
          ),
          companyId,
          name: item.name || '',
          description: item.description || item.name || '',
          quantity: item.quantity ?? undefined,
          weight: item.weight ?? undefined,
          dimensions: item.dimensions ?? undefined,
          unitMeasure: this.mapUnitMeasure(item.unitMeasure),
          measurementMagnitude: item.measurementMagnitude ?? undefined,
          images: item.images ?? [],
          urls: validUrls,
          categorySupplierIds: finalCategoryIds,
        };
      });

      events?.onStatusChange?.('validating', 'Validando productos similares en base de datos...');
      events?.onProgress?.(90);

      // Validar y buscar productos/servicios similares en la base de datos
      const validatedResult = await this.validateAndMatchProducts(result, companyId);

      events?.onStatusChange?.(
        'completed',
        `Extracción completada: ${validatedResult.length} ítems encontrados`,
      );
      events?.onProgress?.(100);

      // Log de categorías asignadas
      validatedResult.forEach((item, index) => {
        console.log(
          `🪲 Final product ${index + 1}: categorySupplierIds = [${item.categorySupplierIds?.join(', ') || 'none'}]`,
        );
      });

      console.log('🪲 Validated result:', validatedResult);

      return validatedResult;
    } catch (error) {
      events?.onStatusChange?.('error', `Error: ${error.message}`);
      throw new HttpException(
        `Error extracting products: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  private buildUserContentForImage(
    fileUrl: string,
    companyId: string,
    defaultType: PurchaseItemType,
    attachFileUrlAsSource: boolean,
    categories: Array<{ _id: Types.ObjectId; name: string }>,
  ) {
    return [
      {
        type: 'text' as const,
        text: this.buildBaseInstruction(companyId, defaultType, attachFileUrlAsSource, categories),
      },
      { type: 'image_url' as const, image_url: { url: fileUrl } },
    ];
  }

  private buildUserContentForPdfText(
    pdfText: string,
    fileUrl: string,
    companyId: string,
    defaultType: PurchaseItemType,
    attachFileUrlAsSource: boolean,
    categories: Array<{ _id: Types.ObjectId; name: string }>,
  ) {
    return `${this.buildBaseInstruction(companyId, defaultType, attachFileUrlAsSource, categories)}

CONTENIDO DEL PDF (estructura preservada por filas):
El texto está organizado por filas. Cada línea representa una fila del documento.
Los elementos de una misma fila están separados por " | ".
IMPORTANTE: Para cada producto, lee la cantidad de la MISMA línea/fila donde está el nombre del producto.

${pdfText}`;
  }

  private buildUserContentForExcelData(
    excelData: string,
    fileUrl: string,
    companyId: string,
    defaultType: PurchaseItemType,
    attachFileUrlAsSource: boolean,
    categories: Array<{ _id: Types.ObjectId; name: string }>,
  ) {
    return `${this.buildBaseInstruction(companyId, defaultType, attachFileUrlAsSource, categories)}

DATOS EXTRAÍDOS DEL EXCEL:
${excelData}`;
  }

  private buildBaseInstruction(
    companyId: string,
    defaultType: PurchaseItemType,
    attachFileUrlAsSource: boolean,
    categories: Array<{ _id: Types.ObjectId; name: string }>,
  ): string {
    // Construir el listado de categorías para el prompt
    const categoriesList =
      categories.length > 0
        ? categories
            .map((cat) => `  - ID: ${cat._id.toString()} | Nombre: "${cat.name}"`)
            .join('\n')
        : '  (No hay categorías disponibles)';

    return `Tarea: Extraer listado de productos/servicios de este documento.

Parámetros de sistema:
- companyId: ${companyId}
- defaultType (solo si ambiguo): ${defaultType}
- attachFileUrlAsSource: ${attachFileUrlAsSource}

CATEGORÍAS DE PROVEEDOR DISPONIBLES (OBLIGATORIO - DEBES SELECCIONAR AL MENOS UNA POR PRODUCTO):
Analiza el nombre y descripción de cada producto y selecciona la categoría MÁS ÓPTIMA de esta lista:
${categoriesList}

IMPORTANTE: Para cada producto extraído, DEBES incluir en categorySupplierIds al menos UN ID de categoría de la lista anterior. Selecciona la categoría más relevante basándote en:
- Coincidencia de palabras clave
- Relación semántica (ej: "TUBERIA SANITARIA" → categoría relacionada con tuberías o sanitarios)
- Si hay múltiples opciones, elige la MÁS ESPECÍFICA
- Si ninguna es perfecta, elige la MÁS GENÉRICA o la que mejor se aproxime
- NUNCA dejes categorySupplierIds vacío []

⚠️⚠️⚠️ INSTRUCCIONES CRÍTICAS - ALINEACIÓN DE CANTIDADES ⚠️⚠️⚠️

CANTIDADES (PRIORIDAD ABSOLUTA #1):

1. IDENTIFICA la columna de cantidad UNA VEZ al inicio:
   - Busca en encabezados: CANT, CANTIDAD, CANT., QTY, QUANTITY, etc.
   - Anota el índice/posición de esa columna

2. Para CADA producto (procesa fila por fila, en orden):
   a) Identifica la fila donde está el nombre del producto
   b) En esa MISMA fila, busca la columna de cantidad que identificaste
   c) Lee SOLO el número de esa celda específica (intersección: fila del producto × columna de cantidad)
   d) NO leas números de otras filas (anterior o siguiente)
   e) Si la celda está vacía en esa fila, usa null

3. VERIFICACIÓN DE ALINEACIÓN:
   - Cada producto debe tener la cantidad de su propia fila
   - Si Producto 1 está en fila 1, su cantidad debe venir de la fila 1
   - Si Producto 2 está en fila 2, su cantidad debe venir de la fila 2
   - NO mezcles cantidades entre filas

4. REGLAS PROHIBIDAS:
   - NO heredes cantidades de otras filas
   - NO inventes valores (no uses 0, no asumas 1)
   - NO tomes la cantidad de la fila anterior o siguiente
   - NO asumas que todas las cantidades son iguales

⚠️⚠️⚠️ NOMBRES Y DESCRIPCIONES - COPIA EXACTA ⚠️⚠️⚠️
🚫 PROHIBIDO: Modificar, interpretar, resumir, traducir o cambiar CUALQUIER carácter del texto original.
✅ OBLIGATORIO: Copiar EXACTAMENTE el texto tal como aparece, carácter por carácter.

- Toma TODO el texto completo de la columna DESCRIPCIÓN/PRODUCTO/DETALLE/ITEM, sin truncar, sin resumir
- Copia literal el texto visible completo, preserva mayúsculas, símbolos (6", 90°, Ø), acentos
- Si la descripción ocupa múltiples celdas en la misma fila, concatena todo el contenido
- Si no hay descripción separada, usa el mismo texto completo en name y description

DATOS:
- Solo extrae lo que está visible en el documento
- NO asumas, NO inventes, NO agregues información

Salida requerida: Arreglo JSON de objetos exactamente con las claves en orden:
["type","companyId","name","description","quantity","weight","dimensions","unitMeasure","measurementMagnitude","images","urls","categorySupplierIds"]`;
  }

  /**
   * Extract text content from a remote PDF URL preserving row structure.
   * Groups text items by Y coordinate to maintain table structure.
   */
  private async extractTextFromPdf(fileUrl: string): Promise<string> {
    try {
      const response = await axios.get(fileUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });

      const pdfjsLib = await Function('return import("pdfjs-dist/legacy/build/pdf.mjs")')();

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(response.data),
        useSystemFonts: true,
      });

      const pdfDocument = await loadingTask.promise;
      let fullText = '';

      for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
        const page = await pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();

        // Group text items by Y coordinate (rows)
        interface TextItem {
          text: string;
          x: number;
          y: number;
        }

        const items: TextItem[] = textContent.items.map((item: any) => {
          const transform = item.transform;
          const x = transform[4];
          const y = transform[5];

          return {
            text: item.str,
            x,
            y,
          };
        });

        // Group by Y coordinate (with tolerance for slight variations)
        const tolerance = 2; // pixels tolerance for same row
        const rows: Map<number, TextItem[]> = new Map();

        items.forEach((item) => {
          // Find existing row with similar Y coordinate
          let foundRow = false;

          for (const [rowY, rowItems] of rows.entries()) {
            if (Math.abs(item.y - rowY) <= tolerance) {
              rowItems.push(item);
              foundRow = true;
              break;
            }
          }

          if (!foundRow) {
            rows.set(item.y, [item]);
          }
        });

        // Sort rows by Y coordinate (top to bottom, descending Y)
        const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);

        // Build text preserving row structure
        sortedRows.forEach(([_y, rowItems]) => {
          // Sort items in row by X coordinate (left to right)
          rowItems.sort((a, b) => a.x - b.x);

          // Join items in row with spaces, but preserve structure
          const rowText = rowItems.map((item) => item.text).join(' | ');

          fullText += rowText + '\n';
        });

        fullText += '\n--- Página ' + pageNum + ' ---\n\n';
      }

      return fullText.trim();
    } catch (error) {
      throw new HttpException(
        `Error extrayendo texto del PDF: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  /**
   * Extrae datos de productos de un archivo Excel.
   * Busca automáticamente la fila de encabezados y las columnas relevantes.
   * Maneja diferentes formatos de Excel de manera flexible.
   */
  private async extractDataFromExcel(fileUrl: string): Promise<string> {
    try {
      // Descargar el archivo Excel desde la URL
      const response = await axios.get(fileUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });

      // Leer el workbook de Excel
      const workbook = XLSX.read(response.data, { type: 'array' });

      // Obtener la primera hoja del workbook
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // Convertir la hoja a un array bidimensional (filas y columnas)
      // raw: true mantiene números como números (importante para cantidades)
      // defval: null para celdas vacías
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: null,
        raw: true, // Mantener números como números para poder detectarlos correctamente
      }) as any[][];

      if (jsonData.length === 0) {
        throw new Error('El archivo Excel está vacío.');
      }

      // Buscar automáticamente la fila de encabezados
      // Busca en las primeras 20 filas por palabras clave comunes de encabezados
      let headerRowIndex = -1;
      const headerKeywords = [
        'descripcion',
        'descripción',
        'producto',
        'item',
        'detalle',
        'cant',
        'cantidad',
        'qty',
        'quantity',
        'unidad',
        'und',
        'um',
      ];

      for (let i = 0; i < Math.min(20, jsonData.length); i++) {
        const row = jsonData[i];

        if (!row) continue;

        // Contar cuántas palabras clave de encabezado aparecen en esta fila
        const headerMatches = row.filter((cell) => {
          if (!cell) return false;

          const cellLower = String(cell).toLowerCase().trim();

          return headerKeywords.some((keyword) => cellLower.includes(keyword));
        }).length;

        // Si hay al menos 2 coincidencias, probablemente es la fila de encabezados
        if (headerMatches >= 2) {
          headerRowIndex = i;
          console.log(`🪲 Excel: Encabezados encontrados en fila ${i + 1} (índice ${i})`);
          break;
        }
      }

      // Si no se encontró la fila de encabezados, usar la primera fila como fallback
      if (headerRowIndex === -1) {
        headerRowIndex = 0;
        console.log('🪲 Excel: No se encontró fila de encabezados, usando primera fila');
      }

      const headers = jsonData[headerRowIndex];
      const dataStartRowIndex = headerRowIndex + 1; // Los datos empiezan después de los encabezados
      const products: any[] = [];

      // Buscar índices de columnas con búsqueda flexible
      let descripcionCol = -1;
      let cantCol = -1;
      let undCol = -1;

      // Patrones de búsqueda para cada tipo de columna
      const descripcionPatterns = [
        'descripcion',
        'descripción',
        'producto',
        'item',
        'detalle',
        'concepto',
        'articulo',
        'nombre',
      ];

      const cantidadPatterns = [
        'cant',
        'cantidad',
        'qty',
        'quantity',
        'cant.',
        'qty.',
        'cantidad.',
      ];

      const unidadPatterns = ['und', 'unidad', 'um', 'u.m.', 'und.', 'u.m', 'unidad medida'];

      // Buscar columnas por nombre de encabezado
      headers.forEach((header, index) => {
        if (!header) return;
        const headerLower = String(header).toLowerCase().trim();

        // Buscar columna de descripción
        if (descripcionCol === -1) {
          if (descripcionPatterns.some((pattern) => headerLower.includes(pattern))) {
            descripcionCol = index;
            console.log(`🪲 Excel: Columna DESCRIPCIÓN encontrada en índice ${index}: "${header}"`);
          }
        }

        // Buscar columna de cantidad
        if (cantCol === -1) {
          if (
            cantidadPatterns.some(
              (pattern) => headerLower === pattern || headerLower.includes(pattern),
            )
          ) {
            cantCol = index;
            console.log(`🪲 Excel: Columna CANTIDAD encontrada en índice ${index}: "${header}"`);
          }
        }

        // Buscar columna de unidad
        if (undCol === -1) {
          if (
            unidadPatterns.some(
              (pattern) => headerLower === pattern || headerLower.includes(pattern),
            )
          ) {
            undCol = index;
            console.log(`🪲 Excel: Columna UNIDAD encontrada en índice ${index}: "${header}"`);
          }
        }
      });

      // Si no se encontraron por nombre, buscar por posición relativa
      // Asumir que descripción está antes de cantidad, y unidad cerca
      if (descripcionCol === -1 && cantCol !== -1) {
        // Si encontramos cantidad pero no descripción, buscar antes de cantidad
        for (let i = 0; i < cantCol; i++) {
          const cell = headers[i];

          if (cell && String(cell).trim().length > 0) {
            descripcionCol = i;
            console.log(`🪲 Excel: Columna DESCRIPCIÓN inferida en índice ${i}`);
            break;
          }
        }
      }

      // Fallback: usar posiciones por defecto si no se encontraron
      if (descripcionCol === -1) {
        descripcionCol = 0; // Primera columna como fallback
        console.log('🪲 Excel: Usando primera columna como DESCRIPCIÓN (fallback)');
      }
      if (cantCol === -1) {
        // Buscar la primera columna numérica después de descripción
        for (let i = descripcionCol + 1; i < headers.length; i++) {
          // Verificar si hay números en las primeras filas de datos
          let hasNumbers = false;

          for (
            let j = dataStartRowIndex;
            j < Math.min(dataStartRowIndex + 5, jsonData.length);
            j++
          ) {
            const cell = jsonData[j]?.[i];

            if (cell !== null && cell !== undefined) {
              const numValue =
                typeof cell === 'number' ? cell : parseFloat(String(cell).replace(/,/g, ''));

              if (!isNaN(numValue) && numValue > 0) {
                hasNumbers = true;
                break;
              }
            }
          }

          if (hasNumbers) {
            cantCol = i;
            console.log(`🪲 Excel: Columna CANTIDAD inferida en índice ${i} (columna numérica)`);
            break;
          }
        }
      }

      console.log(
        `🪲 Excel: Columnas finales - DESCRIPCIÓN: ${descripcionCol}, CANTIDAD: ${cantCol}, UNIDAD: ${undCol}`,
      );

      // Extraer productos desde la fila después de los encabezados
      for (let i = dataStartRowIndex; i < jsonData.length; i++) {
        const row = jsonData[i];

        // Saltar filas completamente vacías
        if (
          !row ||
          row.every((cell) => cell === null || cell === undefined || String(cell).trim() === '')
        ) {
          continue;
        }

        // Extraer descripción (nombre del producto)
        const descripcion = row[descripcionCol] ? String(row[descripcionCol]).trim() : '';

        // Saltar si no hay descripción
        if (!descripcion) {
          continue;
        }

        // Extraer cantidad con manejo robusto de diferentes formatos
        let quantity: number | null = null;

        if (cantCol !== -1 && cantCol < row.length) {
          const cant = row[cantCol];

          // Manejar diferentes tipos de datos: número, string numérico, etc.
          if (cant !== null && cant !== undefined) {
            // Si es un número directamente, usarlo
            if (typeof cant === 'number') {
              quantity = cant;
            } else {
              // Si es string, limpiar y parsear
              const cantStr = String(cant).trim().replace(/,/g, '').replace(/\s+/g, '');

              if (cantStr.length > 0) {
                const parsed = parseFloat(cantStr);

                if (!isNaN(parsed) && isFinite(parsed)) {
                  quantity = parsed;
                }
              }
            }
          }
        }

        // Extraer unidad de medida del Excel
        const rawUnit =
          undCol !== -1 && undCol < row.length && row[undCol] ? String(row[undCol]).trim() : '';

        // Mapear la unidad de medida extraída a un valor de la constante unitMeasure
        // Esto asegura que siempre usemos un valor estándar de la constante
        const mappedUnit = this.mapUnitMeasure(rawUnit);

        // Log para debug (solo primeros 3 productos)
        if (products.length < 3) {
          console.log(
            `🪲 Excel: Producto ${products.length + 1} - Nombre: "${descripcion.substring(0, 40)}...", Cantidad: ${quantity ?? 'null'}, Unidad original: "${rawUnit || 'null'}", Unidad mapeada: "${mappedUnit || 'null'}"`,
          );
        }

        products.push({
          name: descripcion,
          description: descripcion,
          quantity: quantity,
          unitMeasure: mappedUnit || null, // Usar la unidad mapeada, que será un valor de unitMeasure o null
        });
      }

      console.log(`🪲 Excel: Total de productos extraídos: ${products.length}`);

      // Formatear datos para procesamiento por IA
      // Incluir información estructurada que la IA pueda interpretar fácilmente
      const formattedData = products
        .map((product, index) => {
          return `Producto ${index + 1}:
- Nombre/Descripción: ${product.name}
- Cantidad: ${product.quantity !== null ? product.quantity : 'No especificada'}
- Unidad de Medida: ${product.unitMeasure || 'No especificada'}`;
        })
        .join('\n\n');

      return formattedData || 'No se encontraron productos en el archivo Excel.';
    } catch (error) {
      console.error('🪲 Error extrayendo Excel:', error);
      throw new HttpException(
        `Error extrayendo datos del Excel: ${error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  private resolveItemType(
    rawType: PurchaseItemType | string | undefined,
    name?: string,
    description?: string,
    fallback?: PurchaseItemType,
  ): PurchaseItemType {
    const normalized = typeof rawType === 'string' ? rawType.toLowerCase().trim() : rawType;

    if (normalized === PurchaseItemType.product || normalized === 'product') {
      return PurchaseItemType.product;
    }

    if (normalized === PurchaseItemType.service || normalized === 'service') {
      return PurchaseItemType.service;
    }

    const text = `${name ?? ''} ${description ?? ''}`.toLowerCase();
    const serviceKeywords = [
      'servicio',
      'instalación',
      'mantenimiento',
      'soporte',
      'consultoría',
      'capacit',
      'mano de obra',
      'alquiler',
      'renta',
      'arrendamiento',
      'asesoría',
      'implementación',
      'configuración',
      'honorario',
      'fee',
    ];
    const productHints = [
      'unidad',
      'pieza',
      'modelo',
      'sku',
      'código',
      'referencia',
      'marca',
      'um',
      'u.m.',
      'cantidad',
      'qty',
    ];

    const isService = serviceKeywords.some((k) => text.includes(k));
    const isProduct = productHints.some((k) => text.includes(k));

    if (isService && !isProduct) return PurchaseItemType.service;
    if (isProduct && !isService) return PurchaseItemType.product;

    return fallback ?? PurchaseItemType.product;
  }

  /**
   * Calcula la similitud entre dos strings usando la distancia de Levenshtein normalizada
   * @param str1 - Primer string
   * @param str2 - Segundo string
   * @returns Valor entre 0 y 1, donde 1 es idéntico y 0 es completamente diferente
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();

    if (s1 === s2) return 1.0;
    if (s1.length === 0 || s2.length === 0) return 0.0;

    // Calcular distancia de Levenshtein
    const matrix: number[][] = [];

    for (let i = 0; i <= s2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= s1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= s2.length; i++) {
      for (let j = 1; j <= s1.length; j++) {
        if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // sustitución
            matrix[i][j - 1] + 1, // inserción
            matrix[i - 1][j] + 1, // eliminación
          );
        }
      }
    }

    const distance = matrix[s2.length][s1.length];
    const maxLength = Math.max(s1.length, s2.length);

    return 1 - distance / maxLength;
  }

  /**
   * Busca un producto o servicio similar en la base de datos por nombre
   * @param name - Nombre del producto/servicio a buscar
   * @param type - Tipo de producto/servicio
   * @param companyId - ID de la compañía
   * @param threshold - Umbral mínimo de similitud (0-1), por defecto 0.5
   * @returns El producto o servicio más similar encontrado, o null si no hay ninguno con similitud suficiente
   */
  private async findSimilarProductOrService(
    name: string,
    type: PurchaseItemType,
    companyId: string,
    threshold: number = 0.5,
  ): Promise<Product | Service | null> {
    const companyObjectId = new Types.ObjectId(companyId);
    const normalizedName = name.toLowerCase().trim();

    // Extraer palabras clave principales para mejorar el cálculo de similitud
    const keywords = this.extractKeywords(normalizedName);

    // Construir query base - buscar TODOS los productos/servicios de la compañía
    // NO filtramos por type aquí porque el type solo determina qué modelo usar
    // (ProductModel vs ServiceModel), no debe usarse como filtro en la query
    const baseQuery: any = {
      companyId: companyObjectId,
      isActive: true,
      deletedAt: null,
    };

    // Proyección optimizada: solo los campos necesarios para hacer la consulta más rápida y ligera
    const projection = {
      _id: 1,
      name: 1,
      companyId: 1,
      description: 1,
      type: 1,
    };

    if (type === PurchaseItemType.product) {
      // Buscar productos con la query base y proyección optimizada
      const products = await this.productModel.find(baseQuery, projection).lean().exec();

      // Debug temporal
      if (name.toLowerCase().includes('macbook') || name.toLowerCase().includes('paracetamol')) {
        console.log(
          `🪲 Searching for "${name}" in ProductModel: Found ${products.length} products`,
        );
        console.log(
          `🪲 Query: companyId=${companyId}, isActive=true, deletedAt=null (no type filter)`,
        );
      }

      // Calcular similitud para cada producto y encontrar el más similar
      let bestMatch: { product: Product; similarity: number } | null = null;

      for (const product of products) {
        // Calcular similitud tanto con el nombre como considerando palabras clave
        const similarity = this.calculateEnhancedSimilarity(name, product.name, keywords);

        // Debug temporal para productos específicos
        if (name.toLowerCase().includes('macbook') || name.toLowerCase().includes('paracetamol')) {
          console.log(
            `🪲 Comparing "${name}" with "${product.name}": similarity=${similarity.toFixed(3)}, threshold=${threshold}`,
          );
        }

        if (similarity >= threshold) {
          if (!bestMatch || similarity > bestMatch.similarity) {
            bestMatch = { product: product as Product, similarity };
          }
        }
      }

      return bestMatch?.product || null;
    } else {
      // Buscar servicios con la query base y proyección optimizada
      const services = await this.serviceModel.find(baseQuery, projection).lean().exec();

      // Calcular similitud para cada servicio y encontrar el más similar
      let bestMatch: { service: Service; similarity: number } | null = null;

      for (const service of services) {
        // Calcular similitud tanto con el nombre como considerando palabras clave
        const similarity = this.calculateEnhancedSimilarity(name, service.name, keywords);

        if (similarity >= threshold) {
          if (!bestMatch || similarity > bestMatch.similarity) {
            bestMatch = { service: service as Service, similarity };
          }
        }
      }

      return bestMatch?.service || null;
    }
  }

  /**
   * Extrae palabras clave importantes del nombre para bús eiguedas
   * Filtra palabras comunes y muy cortas, mantiene las palabras más significativas
   */
  private extractKeywords(name: string): string[] {
    // Eliminar caracteres especiales pero mantener números
    const cleaned = name.replace(/[^\w\s\d]/g, ' ');

    // Dividir en palabras
    const words = cleaned
      .split(/\s+/)
      .filter((w) => w.trim().length > 0)
      .map((w) => w.toLowerCase());

    // Palabras comunes a ignorar (puedes expandir esta lista)
    const stopWords = new Set([
      'de',
      'el',
      'la',
      'los',
      'las',
      'un',
      'una',
      'y',
      'o',
      'con',
      'sin',
      'para',
      'por',
      'marca',
      'modelo',
      'the',
      'a',
      'an',
      'and',
      'or',
      'with',
      'without',
    ]);

    // Filtrar palabras comunes y muy cortas, mantener números y palabras significativas
    const keywords = words.filter((word) => {
      if (stopWords.has(word)) return false;

      if (word.length < 2) return false;

      // Mantener números y palabras de al menos 3 caracteres
      return /^\d+$/.test(word) || word.length >= 3;
    });

    // Si no hay keywords, usar las primeras 3 letras de la primera palabra
    if (keywords.length === 0 && words.length > 0) {
      const firstWord = words[0];

      return [firstWord.substring(0, Math.min(4, firstWord.length))];
    }

    // Retornar hasta 4 keywords más relevantes (las más largas primero)
    return keywords.sort((a, b) => b.length - a.length).slice(0, 4);
  }

  /**
   * Calcula una similitud mejorada que considera tanto la distancia de Levenshtein
   * como la presencia de palabras clave comunes
   */
  private calculateEnhancedSimilarity(str1: string, str2: string, keywords: string[]): number {
    // Similitud base usando Levenshtein
    const baseSimilarity = this.calculateSimilarity(str1, str2);

    // Si la similitud base ya es muy alta, retornarla
    if (baseSimilarity > 0.85) {
      return baseSimilarity;
    }

    // Calcular bonus por palabras clave comunes
    const s2Lower = str2.toLowerCase();

    let keywordMatches = 0;

    for (const keyword of keywords) {
      if (s2Lower.includes(keyword.toLowerCase())) {
        keywordMatches++;
      }
    }

    // Bonus proporcional a la cantidad de keywords que coinciden
    const keywordBonus = keywords.length > 0 ? (keywordMatches / keywords.length) * 0.3 : 0;

    // Combinar similitud base con bonus de keywords
    const enhancedSimilarity = Math.min(1.0, baseSimilarity + keywordBonus);

    return enhancedSimilarity;
  }

  /**
   * Valida los productos extraídos y busca coincidencias similares en la base de datos
   * @param extractedProducts - Array de productos extraídos
   * @param companyId - ID de la compañía
   * @returns Promise con array de productos con datos de BD si existen similares
   */
  private async validateAndMatchProducts(
    extractedProducts: ExtractedProductOrService[],
    companyId: string,
  ): Promise<ExtractedProductOrService[]> {
    const validatedProducts = await Promise.all(
      extractedProducts.map(async (extracted) => {
        const similarProduct = await this.findSimilarProductOrService(
          extracted.name,
          extracted.type,
          companyId,
          0.5, // 50% de similitud mínimo (más permisivo)
        );

        return {
          ...extracted,
          existingProduct: similarProduct || undefined,
        };
      }),
    );

    return validatedProducts;
  }

  private async getCategorySuppliers(companyId: string) {
    const categories = await this.supplierCategoryModel
      .find({ companyId: new Types.ObjectId(companyId) }, { _id: 1, name: 1 })
      .lean();

    return categories;
  }

  /**
   * Busca categorías de proveedor que coincidan con el nombre del producto
   * @param productName - Nombre del producto
   * @param categories - Array de categorías disponibles
   * @returns Array de IDs de categorías que coinciden
   */
  private findMatchingCategories(
    productName: string,
    categories: Array<{ _id: Types.ObjectId; name: string }>,
  ): string[] {
    if (!productName || categories.length === 0) {
      return [];
    }

    const productNameLower = productName.toLowerCase().trim();
    const matchedIds: string[] = [];

    // Extraer palabras clave del nombre del producto
    const productKeywords = this.extractKeywords(productNameLower);

    console.log(
      `🪲 Matching categories for: "${productName}" | Keywords: [${productKeywords.join(', ')}]`,
    );

    categories.forEach((category) => {
      const categoryName = category.name?.toLowerCase().trim() || '';

      if (!categoryName) {
        return;
      }

      // Verificar si el nombre de la categoría está contenido en el nombre del producto
      const categoryInProduct = productNameLower.includes(categoryName);
      // Verificar si el nombre del producto está contenido en la categoría
      const productInCategory = categoryName.includes(productNameLower);
      // Verificar si palabras clave de la categoría están en el producto
      const categoryKeywords = this.extractKeywords(categoryName);
      const hasKeywordMatch =
        categoryKeywords.some((keyword) => productNameLower.includes(keyword)) ||
        productKeywords.some((keyword) => categoryName.includes(keyword));

      // Verificar coincidencias parciales de palabras (más flexible)
      const productWords = productNameLower.split(/\s+/).filter((w) => w.length > 3);
      const categoryWords = categoryName.split(/\s+/).filter((w) => w.length > 3);
      const hasWordMatch =
        productWords.some((word) => categoryName.includes(word)) ||
        categoryWords.some((word) => productNameLower.includes(word));

      // Si hay coincidencia, agregar el ID
      if (categoryInProduct || productInCategory || hasKeywordMatch || hasWordMatch) {
        matchedIds.push(category._id.toString());
        console.log(
          `🪲 ✓ Category match: "${category.name}" → Product: "${productName.substring(0, 50)}..."`,
        );
      } else {
        console.log(`🪲 ✗ No match: "${category.name}" vs "${productName.substring(0, 50)}..."`);
      }
    });

    console.log(
      `🪲 Total matched categories for "${productName.substring(0, 40)}...": ${matchedIds.length}`,
    );

    return matchedIds;
  }
}
