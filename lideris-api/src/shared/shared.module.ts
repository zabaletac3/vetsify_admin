import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { KnowlegeChunk, KnowlegeChunkSchema } from './schemas/knowlege-chunk.schema';
import { PermissionsCacheProvider } from './providers/permissions-cache.provider';
import { OpenAPIProvider } from './providers/open-api.provider';
import { CacheInvalidationService } from './services/cache-invalidation.service';
import { AbacFilterService } from './services/abac-filter.service';
import { EmbeddingsService } from './services/embeddings.service';
import { RetrieverService } from './services/retriever.service';
import { ChatAIRAGService } from './services/chat-ai-rag.service';
import { ReportService } from './services/report.service';
import { PurchaseOrder, PurchaseOrderSchema } from './schemas/purchase-order.schema';
import { Supplier, SupplierSchema } from './schemas/supplier/supplier.schema';
import { ProductExtractionProvider } from './providers/product-extraction.provider';
import { Product, ProductSchema } from './schemas/product.schema';
import { Service, ServiceSchema } from './schemas/service.schema';
import { SupplierCategory, SupplierCategorySchema } from './schemas/category-supplier.schema';
import { Evaluation, EvaluationSchema } from './schemas/evaluation.schema';
import { EvaluationTemplate, EvaluationTemplateSchema } from './schemas/evaluation-template.schema';
import {
  EvaluationCriterion,
  EvaluationCriterionSchema,
} from './schemas/evaluation-criterion.schema';
import { EvaluationAudit, EvaluationAuditSchema } from './schemas/evaluation-audit.schema';
import { OpenRouterLangChainProvider } from './providers/open-router-lang-chain.provider';
import { LangChainProvider } from './providers/lang-chain.provider';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: KnowlegeChunk.name,
        schema: KnowlegeChunkSchema,
      },
      {
        name: PurchaseOrder.name,
        schema: PurchaseOrderSchema,
      },
      {
        name: Supplier.name,
        schema: SupplierSchema,
      },
      {
        name: Product.name,
        schema: ProductSchema,
      },
      {
        name: Service.name,
        schema: ServiceSchema,
      },
      {
        name: SupplierCategory.name,
        schema: SupplierCategorySchema,
      },
      {
        name: Evaluation.name,
        schema: EvaluationSchema,
      },
      {
        name: EvaluationTemplate.name,
        schema: EvaluationTemplateSchema,
      },
      {
        name: EvaluationCriterion.name,
        schema: EvaluationCriterionSchema,
      },
      {
        name: EvaluationAudit.name,
        schema: EvaluationAuditSchema,
      },
    ]),
  ],
  providers: [
    PermissionsCacheProvider,
    OpenAPIProvider,
    CacheInvalidationService,
    AbacFilterService,
    EmbeddingsService,
    RetrieverService,
    ChatAIRAGService,
    ReportService,
    ProductExtractionProvider,
    OpenRouterLangChainProvider,
    LangChainProvider,
  ],
  exports: [
    PermissionsCacheProvider,
    OpenAPIProvider,
    CacheInvalidationService,
    AbacFilterService,
    EmbeddingsService,
    RetrieverService,
    ChatAIRAGService,
    ReportService,
    ProductExtractionProvider,
    OpenRouterLangChainProvider,
    LangChainProvider,
  ],
})
export class SharedModule {}
