import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpException,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiProperty } from '@nestjs/swagger';
import {
  EmbeddingsService,
  ChunkData,
  EmbeddingMetadata,
  ProcessPdfUrlDto,
} from '@shared/services/embeddings.service';
import { RetrieverService } from '@shared/services/retriever.service';

export class ProcessDocumentDto {
  docId: string;
  chunks: ChunkData[];
  metadata: EmbeddingMetadata;
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
}

export class ProcessDocumentUrlDto {
  docId: string;
  url: string;
  metadata: EmbeddingMetadata;
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
}

export class SearchKnowledgeDto {
  @ApiProperty({ description: 'Query to search for' })
  query: string;
  @ApiProperty({ description: 'Top K to return' })
  topK?: number;
  @ApiProperty({ description: 'Company ID' })
  companyId?: string;
  @ApiProperty({ description: 'Modules to search for' })
  modules?: string[];
  @ApiProperty({ description: 'Tags to search for' })
  tags?: string[];
  @ApiProperty({ description: 'Model to use' })
  model?: 'text-embedding-3-small' | 'text-embedding-3-large';
  @ApiProperty({ description: 'Min score to return' })
  minScore?: number;
}

@ApiTags('knowledge-base')
@ApiBearerAuth()
@Controller('knowledge-base')
export class KnowledgeBaseController {
  constructor(
    private readonly embeddingsService: EmbeddingsService,
    private readonly retrieverService: RetrieverService,
  ) {}

  @Version('1')
  @Post('process-document-url')
  @ApiOperation({ summary: 'Procesa un documento y genera embeddings' })
  @ApiResponse({ status: 200, description: 'Documento procesado exitosamente' })
  async processDocumentUrl(@Body() processDocumentUrlDto: ProcessPdfUrlDto) {
    try {
      const result = await this.embeddingsService.upsertChunksFromPdfUrl(processDocumentUrlDto);

      return {
        success: true,
        message: 'Documento procesado exitosamente',
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        `Error procesando documento: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Post('process-document')
  @ApiOperation({ summary: 'Procesa un documento y genera embeddings' })
  @ApiResponse({ status: 200, description: 'Documento procesado exitosamente' })
  async processDocument(@Body() processDocumentDto: ProcessDocumentDto) {
    try {
      const result = await this.embeddingsService.upsertChunksFromPdf(processDocumentDto);

      return {
        success: true,
        message: 'Documento procesado exitosamente',
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        `Error procesando documento: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Get('search')
  @ApiOperation({ summary: 'Busca en la base de conocimientos' })
  @ApiResponse({ status: 200, description: 'Búsqueda realizada exitosamente' })
  async searchKnowledge(@Query() searchDto: SearchKnowledgeDto) {
    try {
      const results = await this.retrieverService.retrieve(searchDto);

      return {
        success: true,
        data: results,
        count: results.length,
      };
    } catch (error) {
      throw new HttpException(
        `Error en búsqueda: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Get('stats/:docId')
  @ApiOperation({ summary: 'Obtiene estadísticas de un documento' })
  @ApiResponse({ status: 200, description: 'Estadísticas obtenidas exitosamente' })
  async getDocumentStats(@Param('docId') docId: string) {
    try {
      const stats = await this.embeddingsService.getChunkStats(docId);

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      throw new HttpException(
        `Error obteniendo estadísticas: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Delete('document/:docId')
  @ApiOperation({ summary: 'Elimina todos los chunks de un documento' })
  @ApiResponse({ status: 200, description: 'Documento eliminado exitosamente' })
  async deleteDocument(@Param('docId') docId: string) {
    try {
      const deletedCount = await this.embeddingsService.deleteChunksByDocId(docId);

      return {
        success: true,
        message: 'Documento eliminado exitosamente',
        data: { deletedCount },
      };
    } catch (error) {
      throw new HttpException(
        `Error eliminando documento: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Version('1')
  @Get('similar/:docId/:chunkIndex')
  @ApiOperation({ summary: 'Encuentra chunks similares a uno específico' })
  @ApiResponse({ status: 200, description: 'Chunks similares encontrados' })
  async findSimilarChunks(
    @Param('docId') docId: string,
    @Param('chunkIndex') chunkIndex: number,
    @Query('topK') topK?: number,
  ) {
    try {
      const results = await this.retrieverService.findSimilarChunks(docId, chunkIndex, topK || 5);

      return {
        success: true,
        data: results,
        count: results.length,
      };
    } catch (error) {
      throw new HttpException(
        `Error buscando chunks similares: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
