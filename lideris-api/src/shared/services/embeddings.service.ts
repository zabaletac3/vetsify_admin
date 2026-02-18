import { createHash, randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ApiProperty } from '@nestjs/swagger';

import { OpenAPIProvider } from '../providers/open-api.provider';
import { KnowlegeChunk, KnowlegeChunkDocument } from '../schemas/knowlege-chunk.schema';

export interface ChunkData {
  text: string;
  page?: number;
  chunkIndex: number;
}

export interface EmbeddingMetadata {
  companyId?: string;
  modules?: string[];
  tags?: string[];
  source?: string;
}

export interface UpsertChunksParams {
  docId: string;
  chunks: ChunkData[];
  metadata: EmbeddingMetadata;
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
}

export class ProcessPdfUrlDto {
  @ApiProperty({
    description: 'URL del archivo PDF a procesar',
    example: 'https://ejemplo.com/documento.pdf',
  })
  pdfUrl: string;

  @ApiProperty({
    description: 'ID de la compañía asociada al documento',
    required: false,
    example: 'company-123',
  })
  companyId?: string;

  @ApiProperty({
    description: 'Módulos relacionados con el documento',
    required: false,
    type: [String],
    example: ['documentacion', 'manuales'],
  })
  modules?: string[];

  @ApiProperty({
    description: 'Etiquetas para categorizar el documento',
    required: false,
    type: [String],
    example: ['manual-usuario', '2024'],
  })
  tags?: string[];

  @ApiProperty({
    description: 'Nombre o identificador de la fuente del documento',
    required: false,
    example: 'Manual de Usuario v1.0',
  })
  source?: string;

  @ApiProperty({
    description: 'Modelo de embeddings a utilizar',
    enum: ['text-embedding-3-small', 'text-embedding-3-large'],
    default: 'text-embedding-3-small',
    required: false,
  })
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
}

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);

  constructor(
    @InjectModel(KnowlegeChunk.name)
    private readonly knowlegeChunkModel: Model<KnowlegeChunkDocument>,
    private readonly openAIProvider: OpenAPIProvider,
  ) {}

  async upsertChunksFromPdfUrl(processPdfUrlDto: ProcessPdfUrlDto) {
    try {
      const { pdfUrl, companyId, modules, tags, source, model } = processPdfUrlDto;

      // 1. Generar un docId único
      const docId = randomUUID();

      // 2. Extraer el texto del PDF
      const pdfText = await this.openAIProvider.extractTextFromPdf(pdfUrl);

      // 3. Dividir el texto en chunks manejables
      // Ejemplo de división por párrafos con superposición
      const chunkSize = 1000; // caracteres
      const overlap = 100; // caracteres de superposición

      const chunks: ChunkData[] = [];
      let chunkIndex = 0;

      // Dividir el texto en párrafos primero
      const paragraphs = pdfText.split('\n\n');
      let currentChunk = '';

      for (const paragraph of paragraphs) {
        if ((currentChunk + paragraph).length < chunkSize) {
          currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
        } else {
          // Guardar el chunk actual
          if (currentChunk) {
            chunks.push({
              text: currentChunk.trim(),
              chunkIndex: chunkIndex++,
            });
          }
          // Comenzar nuevo chunk con superposición
          currentChunk = paragraph;
        }
      }

      // Agregar el último chunk si existe
      if (currentChunk) {
        chunks.push({
          text: currentChunk.trim(),
          chunkIndex: chunkIndex,
        });
      }

      // 4. Preparar metadata
      const metadata: EmbeddingMetadata = {
        companyId,
        modules,
        tags,
        source,
      };

      // 5. Procesar los chunks
      const result = await this.upsertChunksFromPdf({
        docId,
        chunks,
        metadata,
        model,
      });

      return {
        success: true,
        docId,
        stats: result,
        totalChunks: chunks.length,
      };
    } catch (error) {
      throw new HttpException(
        `Error procesando documento: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Procesa y almacena chunks de texto con sus embeddings
   */
  async upsertChunksFromPdf(params: UpsertChunksParams): Promise<{
    processed: number;
    skipped: number;
    errors: number;
  }> {
    const { docId, chunks, metadata, model = 'text-embedding-3-small' } = params;

    this.logger.log(`Procesando ${chunks.length} chunks para documento ${docId}`);

    let processed = 0;
    let skipped = 0;
    let errors = 0;

    // Procesar chunks en lotes para optimizar rendimiento
    const batchSize = 10;

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);

      try {
        const results = await Promise.allSettled(
          batch.map((chunk) => this.processChunk(chunk, docId, metadata, model)),
        );

        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            if (result.value === 'processed') {
              processed++;
            } else {
              skipped++;
            }
          } else {
            errors++;
            this.logger.error(`Error procesando chunk ${i + index}:`, result.reason);
          }
        });

        // Pequeña pausa entre lotes para evitar rate limiting
        if (i + batchSize < chunks.length) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      } catch (error) {
        this.logger.error(`Error procesando lote ${i}-${i + batchSize}:`, error);
        errors += batch.length;
      }
    }

    this.logger.log(
      `Procesamiento completado: ${processed} procesados, ${skipped} omitidos, ${errors} errores`,
    );

    return { processed, skipped, errors };
  }

  /**
   * Procesa un chunk individual
   */
  private async processChunk(
    chunk: ChunkData,
    docId: string,
    metadata: EmbeddingMetadata,
    model: string,
  ): Promise<'processed' | 'skipped'> {
    // Crear hash para idempotencia
    const hash = this.createChunkHash(chunk.text, docId, chunk.chunkIndex);

    // Verificar si ya existe
    const existing = await this.knowlegeChunkModel.findOne({ hash }).lean();

    if (existing) {
      return 'skipped';
    }

    // Generar embedding
    const embedding = await this.generateEmbedding(chunk.text, model);

    // Crear documento
    await this.knowlegeChunkModel.create({
      docId,
      source: metadata.source,
      page: chunk.page,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      embedding,
      companyId: metadata.companyId,
      modules: metadata.modules || [],
      tags: metadata.tags || [],
      hash,
    });

    return 'processed';
  }

  /**
   * Genera embedding para un texto
   */
  private async generateEmbedding(text: string, _model: string): Promise<number[]> {
    try {
      return await this.openAIProvider.createEmbedding(text);
    } catch (error) {
      this.logger.error(
        `Error generando embedding para texto: ${text.substring(0, 100)}...`,
        error,
      );
      throw error;
    }
  }

  /**
   * Crea hash único para un chunk
   */
  private createChunkHash(text: string, docId: string, chunkIndex: number): string {
    const content = `${docId}:${chunkIndex}:${text}`;

    return createHash('sha256').update(content).digest('hex');
  }

  /**
   * Elimina chunks de un documento específico
   */
  async deleteChunksByDocId(docId: string): Promise<number> {
    const result = await this.knowlegeChunkModel.deleteMany({ docId });

    this.logger.log(`Eliminados ${result.deletedCount} chunks del documento ${docId}`);

    return result.deletedCount;
  }

  /**
   * Obtiene estadísticas de chunks por documento
   */
  async getChunkStats(docId: string): Promise<{
    totalChunks: number;
    totalPages: number;
    sources: string[];
  }> {
    const stats = await this.knowlegeChunkModel.aggregate([
      { $match: { docId } },
      {
        $group: {
          _id: null,
          totalChunks: { $sum: 1 },
          totalPages: { $max: '$page' },
          sources: { $addToSet: '$source' },
        },
      },
    ]);

    return stats[0] || { totalChunks: 0, totalPages: 0, sources: [] };
  }

  /**
   * Busca chunks por texto (búsqueda simple)
   */
  async searchChunks(
    query: string,
    filters?: {
      companyId?: string;
      modules?: string[];
      docId?: string;
    },
    limit: number = 10,
  ): Promise<KnowlegeChunkDocument[]> {
    const searchQuery: any = {
      $text: { $search: query },
    };

    if (filters?.companyId) {
      searchQuery.companyId = filters.companyId;
    }

    if (filters?.modules?.length) {
      searchQuery.modules = { $in: filters.modules };
    }

    if (filters?.docId) {
      searchQuery.docId = filters.docId;
    }

    return this.knowlegeChunkModel.find(searchQuery).limit(limit).lean();
  }
}
