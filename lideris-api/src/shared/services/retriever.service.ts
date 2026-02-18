import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

import { OpenAPIProvider } from '../providers/open-api.provider';

export interface RetrievalParams {
  query: string;
  topK?: number;
  companyId?: string;
  modules?: string[];
  tags?: string[];
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
  minScore?: number;
}

export interface RetrievedChunk {
  text: string;
  docId: string;
  source?: string;
  page?: number;
  chunkIndex?: number;
  score: number;
  companyId?: string;
  modules?: string[];
  tags?: string[];
}

@Injectable()
export class RetrieverService {
  private readonly logger = new Logger(RetrieverService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly openAIProvider: OpenAPIProvider,
  ) {}

  /**
   * Realiza búsqueda vectorial y retorna chunks relevantes
   */
  async retrieve(params: RetrievalParams): Promise<RetrievedChunk[]> {
    const {
      query,
      topK = 6,
      companyId,
      modules,
      tags,
      model = 'text-embedding-3-small',
      minScore = 0.7,
    } = params;

    try {
      // Generar embedding para la consulta
      const queryEmbedding = await this.generateQueryEmbedding(query, model);

      // Realizar búsqueda vectorial
      const results = await this.performVectorSearch({
        queryEmbedding,
        topK,
        companyId,
        modules,
        tags,
        minScore,
      });

      this.logger.log(
        `Retrieved ${results.length} chunks for query: "${query.substring(0, 50)}..."`,
      );

      return results;
    } catch (error) {
      this.logger.error('Error en búsqueda vectorial:', error);
      throw error;
    }
  }

  /**
   * Genera embedding para la consulta del usuario
   */
  private async generateQueryEmbedding(query: string, model: string): Promise<number[]> {
    try {
      return await this.openAIProvider.createEmbedding(query);
    } catch (error) {
      this.logger.error('Error generando embedding de consulta:', error);
      throw error;
    }
  }

  /**
   * Ejecuta la búsqueda vectorial en MongoDB
   */
  private async performVectorSearch(params: {
    queryEmbedding: number[];
    topK: number;
    companyId?: string;
    modules?: string[];
    tags?: string[];
    minScore: number;
  }): Promise<RetrievedChunk[]> {
    const { queryEmbedding, topK, companyId, modules, tags, minScore } = params;

    const collection = this.connection.db.collection('knowlege_chunks');

    // Construir filtros
    const filter: any = {};

    if (companyId) {
      filter.companyId = companyId;
    }
    if (modules?.length) {
      filter.modules = { $in: modules };
    }
    if (tags?.length) {
      filter.tags = { $in: tags };
    }

    console.log('QUERY EMBEDDING', queryEmbedding);

    console.log('FILTER', filter);

    const pipeline = [
      {
        $vectorSearch: {
          index: 'vector_index', // Nombre del índice creado en Atlas
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: Math.max(topK * 3, 50), // Más candidatos para mejor precisión
          limit: topK,
          // ...(Object.keys(filter).length > 0 && { filter }),
        },
      },
      {
        $project: {
          _id: 0,
          docId: 1,
          source: 1,
          page: 1,
          chunkIndex: 1,
          text: 1,
          companyId: 1,
          modules: 1,
          tags: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
      ...(Object.keys(filter).length > 0 ? [{ $match: filter }] : []),
      {
        $match: {
          score: { $gte: minScore },
        },
      },
      {
        $sort: { score: -1 },
      },
    ];

    const results = await collection.aggregate(pipeline).toArray();

    return results.map((result) => ({
      text: result.text,
      docId: result.docId,
      source: result.source,
      page: result.page,
      chunkIndex: result.chunkIndex,
      score: result.score,
      companyId: result.companyId,
      modules: result.modules,
      tags: result.tags,
    }));
  }

  /**
   * Búsqueda híbrida: combina búsqueda vectorial con búsqueda de texto
   */
  async hybridSearch(
    params: RetrievalParams & { textWeight?: number; vectorWeight?: number },
  ): Promise<RetrievedChunk[]> {
    const { textWeight = 0.3, vectorWeight = 0.7, ...vectorParams } = params;

    try {
      // Búsqueda vectorial
      const vectorResults = await this.retrieve(vectorParams);

      // Búsqueda de texto (si hay filtros específicos)
      let textResults: RetrievedChunk[] = [];

      if (params.companyId || params.modules?.length) {
        textResults = await this.performTextSearch(params);
      }

      // Combinar y puntuar resultados
      const combinedResults = this.combineSearchResults(
        vectorResults,
        textResults,
        vectorWeight,
        textWeight,
      );

      return combinedResults.slice(0, params.topK || 6);
    } catch (error) {
      this.logger.error('Error en búsqueda híbrida:', error);
      throw error;
    }
  }

  /**
   * Realiza búsqueda de texto tradicional
   */
  private async performTextSearch(params: RetrievalParams): Promise<RetrievedChunk[]> {
    const { query, companyId, modules, topK = 6 } = params;

    const collection = this.connection.db.collection('knowlege_chunks');

    const searchQuery: any = {
      $text: { $search: query },
    };

    if (companyId) {
      searchQuery.companyId = companyId;
    }

    if (modules?.length) {
      searchQuery.modules = { $in: modules };
    }

    const results = await collection
      .find(searchQuery)
      .project({
        _id: 0,
        docId: 1,
        source: 1,
        page: 1,
        chunkIndex: 1,
        text: 1,
        companyId: 1,
        modules: 1,
        tags: 1,
        score: { $meta: 'textScore' },
      })
      .sort({ score: { $meta: 'textScore' } })
      .limit(topK)
      .toArray();

    return results.map((result) => ({
      text: result.text,
      docId: result.docId,
      source: result.source,
      page: result.page,
      chunkIndex: result.chunkIndex,
      score: result.score || 0,
      companyId: result.companyId,
      modules: result.modules,
      tags: result.tags,
    }));
  }

  /**
   * Combina resultados de búsqueda vectorial y de texto
   */
  private combineSearchResults(
    vectorResults: RetrievedChunk[],
    textResults: RetrievedChunk[],
    vectorWeight: number,
    textWeight: number,
  ): RetrievedChunk[] {
    const combinedMap = new Map<string, RetrievedChunk>();

    // Agregar resultados vectoriales
    vectorResults.forEach((result) => {
      const key = `${result.docId}-${result.chunkIndex}`;

      combinedMap.set(key, {
        ...result,
        score: result.score * vectorWeight,
      });
    });

    // Agregar resultados de texto
    textResults.forEach((result) => {
      const key = `${result.docId}-${result.chunkIndex}`;
      const existing = combinedMap.get(key);

      if (existing) {
        // Combinar puntuaciones
        existing.score += result.score * textWeight;
      } else {
        combinedMap.set(key, {
          ...result,
          score: result.score * textWeight,
        });
      }
    });

    return Array.from(combinedMap.values()).sort((a, b) => b.score - a.score);
  }

  /**
   * Obtiene chunks similares a un chunk específico
   */
  async findSimilarChunks(
    docId: string,
    chunkIndex: number,
    topK: number = 5,
  ): Promise<RetrievedChunk[]> {
    try {
      const collection = this.connection.db.collection('knowlege_chunks');

      const numericChunkIndex = Number(chunkIndex);

      // Obtener el chunk original
      const originalChunk = await collection.findOne({
        docId,
        chunkIndex: numericChunkIndex,
      });

      console.log('DOC ID', docId);
      console.log('CHUNK INDEX', chunkIndex);

      console.log('ORIGINAL CHUNK', originalChunk);

      if (!originalChunk) {
        return [];
      }

      // Buscar chunks similares
      return this.retrieve({
        query: originalChunk.text,
        topK,
        companyId: originalChunk.companyId,
        modules: originalChunk.modules,
      });
    } catch (error) {
      this.logger.error('Error buscando chunks similares:', error);
      throw error;
    }
  }
}
