import * as fs from 'fs';
import * as path from 'path';
import * as http from 'http';
import * as https from 'https';

import { Injectable } from '@nestjs/common';
import { HumanMessage, SystemMessage } from 'langchain';
import { LangChainProvider } from '@shared/providers/lang-chain.provider';

import { systemPrompt } from './system.prompt';
import { humanMessage } from './human.message';
import { DocumentContext } from './interfaces';

@Injectable()
export class DocumentAnalyzerAiService {
  constructor(private readonly langChainProvider: LangChainProvider) {}

  /**
   * Descarga un documento desde una URL a un Buffer
   */
  private async downloadDocumentBuffer(url: string): Promise<{ buffer: Buffer; mimeType: string }> {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https') ? https : http;
      const chunks: Buffer[] = [];

      protocol
        .get(url, (response) => {
          if (response.statusCode !== 200) {
            reject(new Error(`Failed to download: ${response.statusCode}`));

            return;
          }

          const mimeType = response.headers['content-type'] || 'application/octet-stream';

          response.on('data', (chunk) => chunks.push(chunk));

          response.on('end', () => {
            const buffer = Buffer.concat(chunks as any);

            resolve({ buffer, mimeType });
          });
        })
        .on('error', (err) => reject(err));
    });
  }

  /**
   * Valida la estructura y calidad del documento en memoria
   */
  private validateDocument(
    buffer: Buffer,
    fileName: string,
  ): { esValido: boolean; razones: string[] } {
    const razones: string[] = [];

    // Validar tamaño
    if (buffer.length === 0) {
      razones.push('El archivo está vacío');
    }
    if (buffer.length > 20 * 1024 * 1024) {
      razones.push('El archivo es demasiado grande (>20MB)');
    }

    // Validar extensión
    const ext = path.extname(fileName).toLowerCase();
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];

    if (!allowedExtensions.includes(ext)) {
      razones.push(`Extensión no permitida: ${ext}`);
    }

    return {
      esValido: razones.length === 0,
      razones,
    };
  }

  /**
   * Extrae texto de un PDF usando pdfjs-dist
   * Preserva la estructura de filas para mejor análisis
   */
  private async extractTextFromPdf(buffer: Buffer): Promise<string> {
    try {
      const pdfjsLib = await Function('return import("pdfjs-dist/legacy/build/pdf.mjs")')();

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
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

          // Join items in row with separator
          const rowText = rowItems.map((item) => item.text).join(' | ');

          fullText += rowText + '\n';
        });

        fullText += '\n--- Página ' + pageNum + ' ---\n\n';
      }

      return fullText.trim();
    } catch (error) {
      throw new Error(`Error extrayendo texto del PDF: ${error.message}`);
    }
  }

  /**
   * Detecta el MIME type real del archivo por magic bytes
   * No confía solo en el Content-Type del servidor
   */
  private detectMimeType(buffer: Buffer, serverMimeType: string): string {
    // 1. Si el servidor dio un mime type específico (no genérico), usarlo
    if (
      serverMimeType &&
      serverMimeType !== 'application/octet-stream' &&
      serverMimeType !== 'binary/octet-stream'
    ) {
      return serverMimeType;
    }

    // 2. Detectar por magic bytes del archivo
    if (buffer.length >= 4) {
      const header = buffer.subarray(0, 4);

      // PDF: %PDF (0x25 0x50 0x44 0x46)
      if (header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46) {
        return 'application/pdf';
      }

      // PNG: ‰PNG (0x89 0x50 0x4e 0x47)
      if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
        return 'image/png';
      }

      // JPEG: 0xff 0xd8 0xff
      if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
        return 'image/jpeg';
      }

      // GIF: GIF (0x47 0x49 0x46)
      if (header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46) {
        return 'image/gif';
      }

      // WebP: RIFF (0x52 0x49 0x46 0x46)
      if (header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46) {
        return 'image/webp';
      }
    }

    // Fallback al mime type del servidor
    return serverMimeType;
  }

  /**
   * Usa IA para analizar y contextualizar el documento
   * - PDFs: Extrae texto primero y lo envía como contenido de texto
   * - Imágenes: Convierte a base64 y envía como image_url
   */
  private async analyzeDocumentWithAI(
    buffer: Buffer,
    mimeType: string,
    _documentUrl?: string,
  ): Promise<any> {
    // Detectar mime type real (no confiar solo en el servidor)
    mimeType = this.detectMimeType(buffer, mimeType);
    const isPdf = mimeType.includes('pdf');
    let messageContent: any;

    // DEBUG: Log para identificar el problema
    console.log(`🔍 DEBUG - mimeType original del servidor vs detectado: "${mimeType}"`);
    console.log(`🔍 DEBUG - isPdf: ${isPdf}`);
    console.log(`🔍 DEBUG - Magic bytes: ${buffer.subarray(0, 4).toString('hex')}`);

    if (isPdf) {
      // Para PDFs: extraer texto y enviarlo como STRING SIMPLE (NO array)
      console.log('📄 Extrayendo texto del PDF...');
      const pdfText = await this.extractTextFromPdf(buffer);

      console.log(`✅ Texto extraído: ${pdfText.length} caracteres`);

      // PDFs = string simple (como product-extraction.provider.ts)
      messageContent = `${humanMessage}\n\nCONTENIDO DEL PDF (estructura preservada por filas):\nEl texto está organizado por filas. Cada línea representa una fila del documento.\nLos elementos de una misma fila están separados por " | ".\n\n${pdfText}`;
    } else {
      // Para imágenes: convertir a base64 y enviar como image_url
      const base64File = buffer.toString('base64');
      const imageType = mimeType.includes('png') ? 'image/png' : 'image/jpeg';
      const dataUrl = `data:${imageType};base64,${base64File}`;

      messageContent = [
        {
          type: 'text',
          text: humanMessage,
        },
        {
          type: 'image_url',
          image_url: {
            url: dataUrl,
          },
        },
      ];
    }

    const message = new HumanMessage({ content: messageContent });

    const response = await this.langChainProvider
      .getLLM()
      .invoke([new SystemMessage(systemPrompt), message]);

    // Limpiar y parsear respuesta
    let jsonText = response.content.toString();

    jsonText = jsonText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    return JSON.parse(jsonText);
  }

  /**
   * Proceso principal del agente: descarga, valida y contextualiza el documento en memoria
   */
  async processDocument(documentUrl: string): Promise<DocumentContext> {
    console.log(`\nDocumentAnalyzerAiService iniciando procesamiento...`);
    console.log(`📥 Descargando documento desde: ${documentUrl}`);

    try {
      let buffer: Buffer;
      let mimeType: string;
      const fileName = path.basename(documentUrl) || 'document.pdf';

      // Paso 1: Obtener el documento (URL o Local)
      if (documentUrl.startsWith('http://') || documentUrl.startsWith('https://')) {
        const result = await this.downloadDocumentBuffer(documentUrl);

        buffer = result.buffer;
        mimeType = result.mimeType;
        console.log(`✅ Documento descargado en memoria (${buffer.length} bytes)`);
      } else {
        // Es un archivo local (para pruebas)
        if (fs.existsSync(documentUrl)) {
          buffer = fs.readFileSync(documentUrl);
          const ext = path.extname(documentUrl).toLowerCase();

          mimeType =
            ext === '.pdf' ? 'application/pdf' : ext === '.png' ? 'image/png' : 'image/jpeg';
          console.log(`✅ Documento leído desde ruta local (${buffer.length} bytes)`);
        } else {
          throw new Error(`Archivo no encontrado: ${documentUrl}`);
        }
      }

      // Paso 2: Validar el documento en memoria
      console.log(`🔍 Validando estructura del documento...`);
      const validation = this.validateDocument(buffer, fileName);

      if (!validation.esValido) {
        console.log(`❌ Documento inválido: ${validation.razones.join(', ')}`);

        return {
          documentType: 'OTRO',
          bank: 'OTRO',
          isValid: false,
          invalidReasons: validation.razones,
          metadata: {
            fileFormat: path.extname(fileName),
            sizeBytes: buffer.length,
            downloadDate: new Date().toISOString(),
          },
          transactions: [],
          documentSummary: 'Invalid document',
          totalAmount: 0,
        };
      }

      console.log(`✅ Documento validado correctamente`);

      // Paso 3: Analizar y contextualizar con IA
      console.log(`🤖 Analizando contenido con IA...`);
      const aiAnalysis = await this.analyzeDocumentWithAI(buffer, mimeType, documentUrl);

      const context: DocumentContext = {
        documentType: aiAnalysis.documentType || 'OTRO',
        bank: aiAnalysis.bank || 'OTRO',
        period: aiAnalysis.period,
        documentNumber: aiAnalysis.documentNumber,
        isValid: true,
        metadata: {
          fileFormat: path.extname(fileName),
          sizeBytes: buffer.length,
          downloadDate: new Date().toISOString(),
        },
        transactions:
          aiAnalysis.transactions?.map((t: any) => ({
            accountNumber: t.accountNumber,
            identificationNumber: t.identificationNumber,
            bankNameDestination: t.bankNameDestination,
            beneficiaryName: t.beneficiaryName,
            paymentMethod: t.paymentMethod,
            amount: t.amount,
            date: t.date,
            reference: t.reference,
            description: t.description,
            status: t.status,
            paymentForm: t.paymentForm,
          })) || [],
        documentSummary: aiAnalysis.documentSummary || 'No summary available',
        totalAmount: aiAnalysis.totalAmount || 0,
        // Map new fields
        companyKey: aiAnalysis.companyKey,
        processDate: aiAnalysis.processDate,
        fileReference: aiAnalysis.fileReference,
        product: aiAnalysis.product,
        sourceAccount: aiAnalysis.sourceAccount,
        fileName: aiAnalysis.fileName,
        reportDate: aiAnalysis.reportDate,
        totalOrders: aiAnalysis.totalOrders,
      };

      console.log(`✅ Analysis completed:`);
      console.log(`   - Type: ${context.documentType}`);
      console.log(`   - Bank: ${context.bank}`);
      console.log(`   - Transactions found: ${context.transactions.length}`);
      console.log(`   - Summary: ${context.documentSummary}`);

      return context;
    } catch (error) {
      console.error(`❌ Error procesando documento:`, error.message);
      throw error;
    }
  }

  /**
   * Genera un reporte legible del análisis
   */
  generateReport(context: DocumentContext): string {
    let report = `\n${'='.repeat(60)}\n`;

    report += `DocumentAnalyzerAiService - ANALYSIS REPORT\n`;
    report += `${'='.repeat(60)}\n\n`;

    report += `📄 DOCUMENT INFORMATION:\n`;
    report += `   Status: ${context.isValid ? '✅ Valid' : '❌ Invalid'}\n`;
    if (!context.isValid) {
      report += `   Reasons: ${context.invalidReasons?.join(', ')}\n`;
    }
    report += `   Type: ${context.documentType}\n`;
    report += `   Bank: ${context.bank}\n`;
    if (context.period) report += `   Period: ${context.period}\n`;
    if (context.documentNumber) report += `   Number: ${context.documentNumber}\n`;
    report += `   Format: ${context.metadata.fileFormat}\n`;
    report += `   Size: ${(context.metadata.sizeBytes / 1024).toFixed(2)} KB\n`;
    report += `   Download date: ${context.metadata.downloadDate}\n`;
    if (context.companyKey) report += `   Company Key: ${context.companyKey}\n`;
    if (context.processDate) report += `   Process Date: ${context.processDate}\n`;
    if (context.sourceAccount) report += `   Source Account: ${context.sourceAccount}\n`;
    if (context.totalOrders) report += `   Total Orders: ${context.totalOrders}\n\n`;

    report += `📊 SUMMARY:\n`;
    report += `   ${context.documentSummary}\n\n`;

    report += `💰 TRANSACTIONS (${context.transactions.length}):\n`;
    context.transactions.forEach((trans, idx) => {
      report += `   ${idx + 1}. ${trans.beneficiaryName}\n`;
      report += `      Account: ${trans.accountNumber}\n`;
      if (trans.identificationNumber) report += `      ID Number: ${trans.identificationNumber}\n`;
      if (trans.bankNameDestination)
        report += `      Destination Bank: ${trans.bankNameDestination}\n`;
      if (trans.paymentMethod) report += `      Payment Method: ${trans.paymentMethod}\n`;
      report += `      Amount: $${trans.amount?.toLocaleString('es-CO') || 'N/A'}\n`;
      report += `      Date: ${trans.date}\n`;
      if (trans.reference) report += `      Ref: ${trans.reference}\n`;
      if (trans.description) report += `      Description: ${trans.description}\n`;
      report += `\n`;
    });

    report += `${'='.repeat(60)}\n`;

    return report;
  }
}
