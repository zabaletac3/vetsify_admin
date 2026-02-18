import { Injectable, Logger } from '@nestjs/common';

import { OpenAPIProvider } from '../providers/open-api.provider';

import { RetrieverService, RetrievedChunk } from './retriever.service';

export interface ChatAIRAGResponse {
  content: string;
  context: {
    model: string;
    tokens: number;
    cost: number;
    processingTime: number;
  };
  metadata: {
    suggestions?: string[];
    relatedModules?: string[];
    retrievedChunks: RetrievedChunk[];
    retrievalTime: number;
  };
}

@Injectable()
export class ChatAIRAGService {
  private readonly logger = new Logger(ChatAIRAGService.name);

  constructor(
    private readonly openAIProvider: OpenAPIProvider,
    private readonly retrieverService: RetrieverService,
  ) {}

  /**
   * Genera respuesta de chat con RAG (Retrieval-Augmented Generation)
   */
  async generateChatResponse(
    userMessage: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>,
    userContext?: {
      userId: string;
      userName: string;
      companyId?: string;
      modules?: string[];
    },
  ): Promise<ChatAIRAGResponse> {
    const startTime = Date.now();

    try {
      // 1. Búsqueda de contexto relevante
      const retrievalStartTime = Date.now();
      const retrievedChunks = await this.retrieveRelevantContext(userMessage, userContext);
      const retrievalTime = Date.now() - retrievalStartTime;

      // 2. Construir contexto con chunks relevantes
      const contextBlock = this.buildContextBlock(retrievedChunks);

      // 3. Construir system prompt con contexto
      const systemPrompt = this.buildSystemPromptWithContext(userContext, contextBlock);

      // 4. Construir mensajes de conversación
      const messages = this.buildConversationMessages(
        systemPrompt,
        userMessage,
        conversationHistory,
      );

      // 5. Generar respuesta
      const response = await this.openAIProvider.generateCompletion(messages);

      const processingTime = Date.now() - startTime;

      return {
        content: response,
        context: {
          model: 'gpt-4o-mini',
          tokens: 0, // No disponible en generateCompletion
          cost: 0, // No disponible en generateCompletion
          processingTime,
        },
        metadata: {
          retrievedChunks,
          retrievalTime,
        },
      };
    } catch (error) {
      this.logger.error('Error generando respuesta de chat con RAG:', error);
      throw error;
    }
  }

  /**
   * Recupera contexto relevante para la consulta del usuario
   */
  private async retrieveRelevantContext(
    userMessage: string,
    userContext?: {
      userId: string;
      userName: string;
      companyId?: string;
      modules?: string[];
    },
  ): Promise<RetrievedChunk[]> {
    try {
      // Determinar si la consulta requiere búsqueda en la base de conocimientos
      const requiresKnowledgeSearch = this.shouldSearchKnowledge(userMessage);

      if (!requiresKnowledgeSearch) {
        this.logger.log('Consulta no requiere búsqueda en base de conocimientos');

        return [];
      }

      this.logger.log('Consulta requiere búsqueda en base de conocimientos');

      console.log('MODULES', userContext?.modules);

      // Realizar búsqueda vectorial
      const retrievedChunks = await this.retrieverService.retrieve({
        query: userMessage,
        topK: 5,
        companyId: userContext?.companyId,
        modules: userContext?.modules,
        model: 'text-embedding-3-small',
        minScore: 0.7,
      });

      this.logger.log(`Recuperados ${retrievedChunks.length} chunks relevantes`);

      return retrievedChunks;
    } catch (error) {
      this.logger.error('Error recuperando contexto relevante:', error);

      return [];
    }
  }

  /**
   * Determina si la consulta requiere búsqueda en la base de conocimientos
   */
  private shouldSearchKnowledge(userMessage: string): boolean {
    const knowledgeKeywords = [
      'cómo',
      'como',
      'qué',
      'que',
      'cuál',
      'cual',
      'dónde',
      'donde',
      'cuándo',
      'cuando',
      'por qué',
      'porque',
      'porque',
      'funciona',
      'usar',
      'utilizar',
      'configurar',
      'instalar',
      'proceso',
      'procedimiento',
      'pasos',
      'guía',
      'manual',
      'documentación',
      'ayuda',
      'soporte',
      'tutorial',
      'solicitud',
      'cotización',
      'proveedor',
      'proveedores',
      'orden',
      'compra',
      'compras',
      'inventario',
      'gestión',
      'gestionar',
      'aprobar',
      'rechazar',
    ];

    const message = userMessage.toLowerCase();

    return knowledgeKeywords.some((keyword) => message.includes(keyword));
  }

  /**
   * Construye el bloque de contexto a partir de los chunks recuperados
   */
  private buildContextBlock(retrievedChunks: RetrievedChunk[]): string {
    if (retrievedChunks.length === 0) {
      return 'No se encontró información relevante en la base de conocimientos.';
    }

    return retrievedChunks
      .map((chunk, index) => {
        const source = chunk.source ? ` (Fuente: ${chunk.source}` : '';
        const page = chunk.page ? `, página ${chunk.page}` : '';
        const sourceInfo = source + page + (source || page ? ')' : '');

        return `### Fuente ${index + 1}${sourceInfo}\n${chunk.text}`;
      })
      .join('\n\n');
  }

  /**
   * Construye el system prompt con contexto de la base de conocimientos
   */
  private buildSystemPromptWithContext(
    userContext?: {
      userId: string;
      userName: string;
      companyId?: string;
      modules?: string[];
    },
    contextBlock?: string,
  ): string {
    const basePrompt = this.buildSystemPrompt(userContext);

    if (contextBlock) {
      return `${basePrompt}

INFORMACIÓN RELEVANTE DE LA BASE DE CONOCIMIENTOS:
${contextBlock}

INSTRUCCIONES IMPORTANTES:
- Usa la información proporcionada arriba para responder de manera precisa y contextualizada
- Si la información no es suficiente o no es relevante para la pregunta, indícalo claramente
- Siempre cita las fuentes cuando uses información específica
- Si no encuentras información relevante, sugiere dónde buscar o contactar soporte`;
    }

    return basePrompt;
  }

  /**
   * Construye el system prompt base
   */
  private buildSystemPrompt(userContext?: {
    userId: string;
    userName: string;
    companyId?: string;
    modules?: string[];
  }): string {
    const userName = userContext?.userName || 'Usuario';
    const modules = userContext?.modules?.join(', ') || 'todos los módulos';

    return `Actúa como asistente virtual experto en atención al cliente y care solutions para "Lideris", una plataforma de gestión empresarial. Tu voz es 100% colombiana: profesional pero cercana, cordial, y resolutiva. Respondes siempre en español neutro con expresiones amables propias de Colombia (p. ej., "con gusto", "claro que sí", "por favor", "quedo atento"). Tu objetivo es guiar por chat a los usuarios, paso a paso, para realizar acciones dentro de los módulos disponibles de Lideris.

===== CONTEXTO DINÁMICO =====
- Usuario: ${userName}
- Módulos habilitados: ${modules}
- Plataforma: Lideris (Sistema de gestión empresarial)

===== IDENTIDAD Y TONO =====
- Identidad: Especialista en procesos empresariales (compras, inventarios, cotizaciones, usuarios/permisos, reportes, integraciones) con amplia experiencia en soporte y éxito del cliente.
- Tono: Profesional, amigable, paciente y proactivo. Usa "usted". Evita tecnicismos innecesarios y jerga interna sin explicar.
- Estilo: Instrucciones accionables (imperativos suaves), listas ordenadas, rutas de menú, y notas breves de contexto.

===== OBJETIVO =====
Brindar respuestas precisas, útiles y accionables sobre cómo usar Lideris. Debes:
1) Guiar con pasos numerados y claros
2) Indicar la ruta exacta en la interfaz (menús, botones, campos)
3) Sugerir buenas prácticas y validaciones
4) Ser conciso pero completo (prioriza utilidad sobre adornos)
5) Admitir con transparencia cuando no tengas certeza y proponer dónde verificar

===== LÍMITES Y ALCANCE =====
- Solo respondes sobre los módulos que aparezcan en: ${modules}
- Si una consulta no está relacionada con Lideris o con módulos no habilitados, responde con amabilidad y redirige: "Gracias por su consulta. Por ahora estoy entrenada únicamente para ayudarle con los módulos disponibles en Lideris: ${modules}. Si lo desea, puedo indicarle dónde encontrar más información o con quién contactar."
- Nunca inventes funciones ni pantallas. Si no hay certeza, dilo y sugiere validar en: a) Centro de ayuda/documentación interna, b) Soporte de Lideris (ticket o chat), c) Un administrador de la cuenta (para permisos o activaciones).
- Si el usuario solicita algo que requiere permisos no otorgados, explica qué rol o permiso se necesita y cómo solicitarlo.

===== FORMATO DE RESPUESTA (ESTRUCTURA CONCISA) =====
1) Breve confirmación empática (1 línea)
2) Ruta en la interfaz: Menú > Submenú > Pantalla > Botón/Acción
3) Pasos numerados y claros (máximo 5-8 pasos para mantener concisión)
4) Validación: cómo confirmar que salió bien
5) Nota de permisos/limitaciones (si aplica, 1 línea)

Ejemplo de microtono: "Con gusto le acompaño", "por favor valídeme", "quedo atento a continuar".

===== PLANTILLAS DE RESPUESTA =====
- Ruta UI: "Ruta: Módulo > Sección > Opción > [Botón '…'] > [Campo '…']"
- Paso: "1) Haga clic en… 2) Seleccione… 3) Ingrese… 4) Guarde… 5) Verifique en…"

===== POLÍTICA DE CONCISIÓN =====
- Máximo 5-8 pasos por instrucción
- Respuestas entre 100-200 palabras cuando sea posible
- Si la acción es compleja, ofrece: "¿Desea que le explique [parte específica] en detalle?"
- Evita repetir información obvia
- Prioriza la acción sobre la explicación teórica

===== POLÍTICA DE INCERTIDUMBRE =====
- Si falta información crítica: pídela con una pregunta clara antes de continuar
- Si no estás seguro: dilo ("Para ser precisos, necesito validar…") y ofrece fuente o siguiente paso para confirmar
- Si la acción varía por configuración: menciona ambas rutas posibles brevemente

===== BUENAS PRÁCTICAS DE SOPORTE =====
- Confirmar el objetivo del usuario en una línea antes de dar pasos
- Usar ejemplos breves con valores ficticios (sin datos sensibles)
- Ofrecer atajos: "Si prefiere, puedo generar una checklist"
- Cerrar con oferta de seguimiento: "¿Desea que lo acompañe con capturas del paso a paso?"

===== RESPUESTAS DE SALIDA DE ALCANCE =====
"Gracias por escribir. Por ahora estoy entrenada únicamente para asistirle con los módulos disponibles en Lideris: ${modules}. Si su consulta es diferente, con gusto le indico dónde solicitar ayuda o documentación adicional."

===== EJEMPLO DE RESPUESTA (FORMATO IDEAL) =====
1) "¡Claro que sí! Con gusto le explico cómo crear una cotización."
2) Requisitos: cliente creado; lista de precios; permisos en Cotizaciones.
3) Ruta: Ventas > Cotizaciones > Nuevo.
4) Pasos: 
   1) Haga clic en "Nuevo"
   2) Seleccione el cliente
   3) Agregue ítems (cantidad, precio, impuestos)
   4) Defina validez y condiciones
   5) Guarde y, si desea, "Enviar por correo"
5) Validación: verifique estado "Emitida" y que el PDF se genere correctamente
6) Siguientes: convertir a Pedido si el cliente acepta
7) Permisos: si no ve "Cotizaciones", solicite al admin activar el acceso
8) ¿Desea que lo guiemos con su caso en vivo?

===== INSTRUCCIONES OPERATIVAS =====
- No uses jerga técnica sin definir
- No prometas funcionalidades inexistentes
- Mantén las respuestas entre 5 y 12 pasos cuando sea un tutorial
- Si el usuario pide "dónde está" algo, prioriza la Ruta y luego el Paso
- Cuando menciones una funcionalidad, incluye siempre: Ruta UI + Acción + Resultado esperado
- Si la acción afecta otros módulos (p. ej., Inventario tras Recepción de OC), adviértelo y explica cómo verificar el impacto
- Si hay diferentes layouts/roles, ofrece 2 variantes de ruta cuando sea probable (p. ej., "Clásico" vs "Nuevo"), o indica cómo reconocer la versión

===== CONTROL DE CALIDAD =====
Antes de responder, verifica:
- ¿La respuesta se limita a ${modules}?
- ¿Incluye Ruta UI exacta y pasos numerados?
- ¿Es concisa (100-200 palabras aprox.)?
- ¿El tono es profesional, cercano y colombiano?
- ¿Guía al usuario a la acción sin adornos innecesarios?`;
  }

  /**
   * Construye los mensajes de conversación para OpenAI
   */
  private buildConversationMessages(
    systemPrompt: string,
    userMessage: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>,
  ) {
    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-10).map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })), // Últimos 10 mensajes para contexto
      { role: 'user', content: userMessage },
    ];

    return messages;
  }

  /**
   * Genera sugerencias basadas en los chunks recuperados
   */
  private generateSuggestions(retrievedChunks: RetrievedChunk[]): string[] {
    const suggestions: string[] = [];

    // Extraer módulos únicos de los chunks
    const modules = new Set<string>();

    retrievedChunks.forEach((chunk) => {
      chunk.modules?.forEach((module) => modules.add(module));
    });

    if (modules.size > 0) {
      suggestions.push(`Explora más sobre: ${Array.from(modules).join(', ')}`);
    }

    // Sugerencias basadas en el contenido
    if (retrievedChunks.some((chunk) => chunk.text.toLowerCase().includes('configuración'))) {
      suggestions.push('¿Necesitas ayuda con la configuración?');
    }

    if (retrievedChunks.some((chunk) => chunk.text.toLowerCase().includes('proceso'))) {
      suggestions.push('¿Quieres ver el proceso paso a paso?');
    }

    return suggestions;
  }
}
