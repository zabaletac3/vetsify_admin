# Guía de Uso - Base de Conocimientos con RAG

## 🚀 **Implementación Completada**

He implementado una solución completa de RAG (Retrieval-Augmented Generation) para tu aplicación Lideris con las siguientes características:

### **Servicios Implementados:**

1. **`EmbeddingsService`** - Gestión de embeddings y chunks
2. **`RetrieverService`** - Búsqueda vectorial
3. **`ChatAIRAGService`** - Chat con contexto de base de conocimientos
4. **`KnowledgeBaseController`** - API REST para gestión

---

## 📋 **Configuración del Índice Vectorial**

**IMPORTANTE:** Asegúrate de que el índice en MongoDB Atlas se llame `vector_index` (no `vector_search_index`).

### **Configuración en MongoDB Atlas:**
- **Vector Path**: `embedding`
- **Dimensions**: `1536`
- **Similarity**: `cosine`
- **Index Name**: `vector_index`

---

## 🔧 **Uso de los Servicios**

### **1. Procesar Documentos PDF**

```typescript
// En tu servicio o controlador
const result = await this.embeddingsService.upsertChunksFromPdf({
  docId: 'manual-usuario-2024',
  chunks: [
    {
      text: 'Para crear una nueva cotización, ve al módulo de Cotizaciones...',
      page: 1,
      chunkIndex: 0,
    },
    {
      text: 'El proceso de aprobación requiere 3 pasos...',
      page: 2,
      chunkIndex: 1,
    },
  ],
  metadata: {
    companyId: 'company-123',
    modules: ['quotations', 'purchases'],
    tags: ['manual', 'cotizaciones'],
    source: 'Manual de Usuario v2.0',
  },
  model: 'text-embedding-3-small',
});

console.log(result);
// { processed: 2, skipped: 0, errors: 0 }
```

### **2. Búsqueda Vectorial**

```typescript
// Buscar información relevante
const results = await this.retrieverService.retrieve({
  query: '¿Cómo crear una cotización?',
  topK: 5,
  companyId: 'company-123',
  modules: ['quotations'],
  model: 'text-embedding-3-small',
  minScore: 0.7,
});

console.log(results);
// [
//   {
//     text: 'Para crear una nueva cotización...',
//     docId: 'manual-usuario-2024',
//     source: 'Manual de Usuario v2.0',
//     page: 1,
//     score: 0.95
//   }
// ]
```

### **3. Chat con RAG**

```typescript
// Usando el servicio RAG específico para chats
const result = await this.chatsRAGService.sendMessage({
  chatRoomId: 'room-123',
  content: '¿Cómo puedo crear una nueva cotización?',
  userId: 'user-123',
  userName: 'Juan Pérez',
  companyId: 'company-123',
  modules: ['quotations'],
});

console.log(result.aiResponse.content);
// "Para crear una nueva cotización, sigue estos pasos..."
console.log(result.aiResponse.metadata.retrievedChunks);
// Array de chunks relevantes utilizados

// O usando directamente el servicio de IA
const response = await this.chatAIRAGService.generateChatResponse(
  '¿Cómo puedo crear una nueva cotización?',
  conversationHistory,
  {
    userId: 'user-123',
    userName: 'Juan Pérez',
    companyId: 'company-123',
    modules: ['quotations'],
  }
);
```

---

## 🌐 **API REST Endpoints**

### **Procesar Documento**
```http
POST /knowledge-base/process-document
Content-Type: application/json

{
  "docId": "manual-usuario-2024",
  "chunks": [
    {
      "text": "Contenido del chunk...",
      "page": 1,
      "chunkIndex": 0
    }
  ],
  "metadata": {
    "companyId": "company-123",
    "modules": ["quotations"],
    "tags": ["manual"],
    "source": "Manual de Usuario"
  },
  "model": "text-embedding-3-small"
}
```

### **Buscar en Base de Conocimientos**
```http
GET /knowledge-base/search?query=¿Cómo crear cotización?&companyId=company-123&topK=5
```

### **Estadísticas de Documento**
```http
GET /knowledge-base/stats/manual-usuario-2024
```

### **Eliminar Documento**
```http
DELETE /knowledge-base/document/manual-usuario-2024
```

### **Chat con RAG**
```http
POST /chats/rag/send-message
Content-Type: application/json

{
  "chatRoomId": "room-123",
  "content": "¿Cómo crear una cotización?",
  "userId": "user-123",
  "userName": "Juan Pérez",
  "companyId": "company-123",
  "modules": ["quotations"]
}
```

### **Estadísticas de Conversación**
```http
GET /chats/rag/stats/room-123
```

### **Chunks Relevantes**
```http
GET /chats/rag/relevant-chunks?query=¿Cómo crear cotización?&companyId=company-123&modules=quotations
```

---

## 🔄 **Integración con Chat Existente**

### **Opción 1: Reemplazar ChatAIService**

```typescript
// En tu ChatsService
constructor(
  private readonly chatAIRAGService: ChatAIRAGService, // En lugar de ChatAIService
) {}

async sendMessage(messageData: SendMessageDto) {
  return this.chatAIRAGService.sendMessage(messageData);
}
```

### **Opción 2: Usar Ambos Servicios**

```typescript
// Usar RAG para consultas específicas, Chat normal para conversación general
async sendMessage(messageData: SendMessageDto) {
  const requiresKnowledge = this.shouldUseRAG(messageData.message);
  
  if (requiresKnowledge) {
    return this.chatAIRAGService.sendMessage(messageData);
  } else {
    return this.chatAIService.generateChatResponse(/* ... */);
  }
}

private shouldUseRAG(message: string): boolean {
  const knowledgeKeywords = ['cómo', 'como', 'qué', 'que', 'funciona', 'usar'];
  return knowledgeKeywords.some(keyword => 
    message.toLowerCase().includes(keyword)
  );
}
```

---

## 📊 **Monitoreo y Métricas**

### **Estadísticas de Conversación**
```typescript
const stats = await this.chatsRAGService.getConversationStats(roomId);
console.log(stats);
// {
//   totalMessages: 10,
//   userMessages: 5,
//   aiMessages: 5,
//   avgProcessingTime: 1200,
//   totalRetrievalTime: 300
// }
```

### **Chunks Relevantes**
```typescript
const chunks = await this.chatsRAGService.getRelevantChunks(
  '¿Cómo configurar inventarios?',
  'company-123',
  ['inventory']
);
```

---

## ⚡ **Optimizaciones Implementadas**

1. **Procesamiento por Lotes**: Los embeddings se procesan en lotes de 10 para optimizar rendimiento
2. **Idempotencia**: Hash SHA256 evita duplicar chunks
3. **Rate Limiting**: Pausas entre lotes para evitar límites de API
4. **Filtros Multi-tenant**: Búsquedas filtradas por companyId y módulos
5. **Búsqueda Híbrida**: Combina búsqueda vectorial con búsqueda de texto
6. **Caché de Contexto**: Reutiliza chunks relevantes en conversaciones

---

## 🚨 **Consideraciones Importantes**

1. **Costo de Embeddings**: `text-embedding-3-small` es más económico que `text-embedding-3-large`
2. **Dimensiones**: Asegúrate de usar 1536 dimensiones en el índice de Atlas
3. **Filtros**: Siempre filtra por `companyId` para multi-tenancy
4. **Monitoreo**: Revisa logs para optimizar `minScore` y `topK`
5. **Limpieza**: Elimina chunks obsoletos regularmente

---

## 🎯 **Próximos Pasos**

1. **Crear el índice en MongoDB Atlas** con el nombre `vector_index`
2. **Probar con un documento PDF** usando la API
3. **Integrar en tu servicio de chat** existente
4. **Monitorear rendimiento** y ajustar parámetros
5. **Implementar limpieza automática** de chunks obsoletos

¡Tu sistema RAG está listo para usar! 🎉
