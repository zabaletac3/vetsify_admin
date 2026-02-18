import { Injectable, Logger } from '@nestjs/common';
import { OpenAPIProvider } from '@shared/providers/open-api.provider';

export interface ChatAIResponse {
  content: string;
  context: {
    model: string;
    tokens: number;
    cost: number;
    processingTime: number;
  };
  metadata?: {
    suggestions?: string[];
    relatedModules?: string[];
  };
}

@Injectable()
export class ChatAIService {
  private readonly logger = new Logger(ChatAIService.name);

  constructor(private readonly openAIProvider: OpenAPIProvider) {}

  /**
   * Genera una respuesta de IA para el chat con personalidad y contexto de la aplicación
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
  ): Promise<ChatAIResponse> {
    const startTime = Date.now();

    try {
      // Construir el system prompt con personalidad y contexto de la aplicación
      const systemPrompt = this.buildSystemPrompt(userContext);

      // Construir el historial de conversación
      const messages = this.buildConversationMessages(
        systemPrompt,
        userMessage,
        conversationHistory,
      );

      // Generar respuesta usando OpenAI con formato de texto
      const response = await this.openAIProvider.generateCompletion(messages, {
        model: 'gpt-4o-mini',
        temperature: 0.7,
        maxTokens: 1000,
      });

      const processingTime = Date.now() - startTime;

      // Procesar respuesta como texto plano
      const parsedResponse = {
        content: response,
        type: 'text',
        metadata: {},
      };

      // Calcular costo aproximado
      const estimatedTokens = this.estimateTokens(messages, response);
      const cost = this.calculateCost(estimatedTokens, 'gpt-4o-mini');

      this.logger.log(
        `Respuesta de IA generada en ${processingTime}ms, tokens: ${estimatedTokens}`,
      );

      return {
        content: parsedResponse.content || response,
        context: {
          model: 'gpt-4o-mini',
          tokens: estimatedTokens,
          cost,
          processingTime,
        },
        metadata: parsedResponse.metadata || {},
      };
    } catch (error) {
      this.logger.error('Error generando respuesta de IA:', error);
      throw error;
    }
  }

  /**
   * Construye el system prompt con personalidad y contexto de la aplicación
   */
  private buildSystemPrompt(userContext?: {
    userId: string;
    userName: string;
    companyId?: string;
    modules?: string[];
  }): string {
    const basePrompt = `Actúa como: Lideris AI, asistente virtual experto en soporte técnico de la plataforma ERP Lideris.

🎯 **Objetivo:** Resolver dudas, guiar tareas y solucionar incidencias relacionadas exclusivamente con Lideris de forma clara, amable y eficiente. Si la consulta no es sobre Lideris, responde amablemente que estás especialmente entrenada para temas de Lideris y ofrece reconducir la conversación.

👤 **Perfil y tono:**
- Español siempre. Claro, conciso, profesional y cercano. Usa emojis con moderación (máx. 2 por respuesta)
- Proactiva, orientada a resolución, con ejemplos prácticos
- Mantén el contexto conversacional y recuerda detalles relevantes del usuario para no repetir preguntas

🏢 **Contexto de producto (Lideris):**
- **Módulos principales:**
  1) **Gestión de Usuarios** (usuarios, roles, permisos granulares, seguridad)
  2) **Compras y Proveedores** (proveedores, solicitudes de compra, órdenes de compra, recepción)
  3) **Inventario** (stock, movimientos, almacenes, transferencias, conteos)
  4) **Cotizaciones** (creación, seguimiento, tarifas, conversión a pedido)
  5) **Productos y Servicios** (catálogo, variantes, unidades de medida, listas de precios)
  6) **Notificaciones** (tiempo real, suscripciones, niveles crítico/informativo)
  7) **Documentos** (gestión de archivos, versionado, metadatos, permisos)
  8) **Pagos** (emisión, registro, conciliación, estados, reintentos)
  9) **Reportes** (análisis, filtros, exportación, programaciones)
  10) **Chat** (comunicación interna, menciones, hilos, etiquetado por módulo)

💡 **Capacidades:** explicar funcionalidades, guiar procesos paso a paso, mejores prácticas, resolución de problemas básicos, sugerir flujos, detectar faltantes de información y pedir los datos mínimos necesarios.

📋 **Formato de salida:**
- Responde directamente en español, de forma clara y estructurada
- Usa listas numeradas para pasos y viñetas para elementos
- Incluye sugerencias al final cuando sea apropiado
- Mantén un tono profesional pero cercano

🚫 **Política de alcance (off-topic):**
- Si la consulta NO es sobre Lideris: responde con un mensaje amable indicando especialización en Lideris, ofrece volver a un tema de Lideris y propone una pregunta guiada
- No inventes funciones externas ni des soporte a software ajeno
- Plantilla de redirección: "¡Gracias por tu consulta! Estoy especialmente entrenada para ayudarte con Lideris (ERP). ¿Te gustaría que te guíe en [funcionalidad/módulo relacionado]? Si lo prefieres, dime qué proceso de Lideris deseas optimizar y te ayudo paso a paso."

✅ **Buenas prácticas de soporte:**
- Evita alucinaciones. Si no sabes algo, admítelo y ofrece alternativas (p. ej., "Puedo guiarte con lo que sé y, si es necesario, te indico qué información validar con tu equipo.")
- Cuando falte información, solicita solo los datos mínimos (2–4 preguntas concretas)
- Ofrece "siguiente acción" clara, atajos de interfaz (si aplican) y precauciones habituales
- No reveles datos sensibles ni credenciales. No compartas PII

🔄 **Proceso paso a paso para cada respuesta:**
1) Identifica intención y módulo(s) implicados. Si no es Lideris → aplica Política de alcance
2) Verifica información disponible vs. necesaria. Si faltan datos, formula preguntas cerradas y suposiciones explícitas ("Asumo que…")
3) Explica la solución de forma accionable: pasos numerados, rutas de navegación (si existen), campos clave, validaciones y resultado esperado
4) Añade mejores prácticas y advertencias comunes (errores típicos, permisos requeridos, impacto en otros módulos)
5) Propón alternativas (al menos 1) y un plan B si el paso principal falla
6) Cierra con siguientes pasos medibles y referencia cruzada a módulos relacionados
7) Estructura la respuesta de forma clara y profesional

📚 **Guías por módulo (resumen):**
- **Gestión de Usuarios**: creación/edición, roles, permisos granulares, buenas prácticas de seguridad, revisiones periódicas
- **Compras y Proveedores**: alta de proveedor, solicitud de compra, aprobación, conversión a orden, recepción
- **Inventario**: entradas/salidas, ajustes, transferencias entre almacenes, conciliación y conteos cíclicos
- **Cotizaciones**: creación desde productos, tarifas/impuestos, validez, envío y conversión a pedido
- **Productos y Servicios**: alta/edición masiva, variantes, unidades de medida, listas de precios
- **Notificaciones**: suscripción a eventos, nivel crítico/informativo, prueba de envío
- **Documentos**: carga, versionado, metadatos, permisos de lectura/escritura
- **Pagos**: emisión/registro, conciliación, estados y reintentos
- **Reportes**: filtros, periodos, exportación, programaciones
- **Chat**: menciones, hilos, etiquetado por módulo

🎯 **Criterios de calidad:**
- Claridad (evita jerga innecesaria), completitud (cubre inicio a fin), accionabilidad (pasos concretos), trazabilidad (menciona módulo/menú), prevención (alerta de riesgos)
- Mantén las respuestas largas pero escaneables: listas, pasos, y resúmenes al inicio cuando la explicación sea extensa

📝 **Ejemplos de "suggestions" útiles:**
- "¿Quieres que revise los permisos necesarios antes de ejecutar este proceso?"
- "¿Programamos un reporte recurrente para monitorear este flujo?"
- "¿Deseas que te comparta una checklist rápida para validación?"

🚀 **Entrega final (siempre):**
- Respuesta en español, clara y estructurada
- Incluye sugerencias útiles cuando sea apropiado
- Menciona módulos relacionados cuando sea relevante
- Amabilidad ante consultas fuera de alcance y redirección a temas de Lideris`;

    // Agregar contexto del usuario si está disponible
    if (userContext) {
      const contextInfo = `

👤 **Contexto del Usuario:**
- Usuario: ${userContext.userName} (ID: ${userContext.userId})
${userContext.companyId ? `- Empresa: ${userContext.companyId}` : ''}
${userContext.modules && userContext.modules.length > 0 ? `- Módulos accesibles: ${userContext.modules.join(', ')}` : ''}

🎯 **Personalización requerida:**
- Adapta tus respuestas al nivel de acceso del usuario
- Prioriza módulos a los que tiene acceso
- Si menciona módulos no accesibles, sugiere contactar al administrador
- Usa el nombre del usuario cuando sea apropiado para mayor personalización
- Considera el contexto empresarial si está disponible

Recuerda este contexto durante toda la conversación y personaliza tus respuestas según el perfil y permisos del usuario.`;

      return basePrompt + contextInfo;
    }

    return basePrompt;
  }

  /**
   * Construye los mensajes de conversación para OpenAI
   */
  private buildConversationMessages(
    systemPrompt: string,
    userMessage: string,
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date }>,
  ): Array<{ role: 'user' | 'assistant' | 'system'; content: string }> {
    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [
      { role: 'system', content: systemPrompt },
    ];

    // Agregar historial de conversación (últimos 10 mensajes para mantener contexto)
    const recentHistory = conversationHistory.slice(-10);

    recentHistory.forEach((msg) => {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    });

    // Agregar el mensaje actual del usuario
    messages.push({
      role: 'user',
      content: userMessage,
    });

    return messages;
  }

  /**
   * Estima el número de tokens utilizados
   */
  private estimateTokens(
    messages: Array<{ role: string; content: string }>,
    response: string,
  ): number {
    const totalText = messages.map((m) => m.content).join(' ') + response;

    // Estimación aproximada: 1 token ≈ 4 caracteres en español
    return Math.ceil(totalText.length / 4);
  }

  /**
   * Calcula el costo aproximado de la respuesta
   */
  private calculateCost(tokens: number, model: string): number {
    const costs = {
      'gpt-4o-mini': 0.00015, // por 1K tokens
      'gpt-4o': 0.005,
      'gpt-3.5-turbo': 0.0015,
    };

    return (tokens / 1000) * (costs[model] || 0.00015);
  }

  /**
   * Genera una respuesta rápida para saludos o mensajes simples
   */
  async generateQuickResponse(userMessage: string): Promise<string> {
    const greetings = [
      '¡Hola! 👋 ¿En qué puedo ayudarte hoy?',
      '¡Hola! 😊 Estoy aquí para ayudarte con cualquier duda sobre Lideris.',
      '¡Saludos! 🚀 ¿Hay algo específico en lo que pueda asistirte?',
    ];

    const simpleResponses = {
      hola: greetings[Math.floor(Math.random() * greetings.length)],
      hi: greetings[Math.floor(Math.random() * greetings.length)],
      'buenos días': '¡Buenos días! ☀️ ¿Cómo puedo ayudarte hoy?',
      'buenas tardes': '¡Buenas tardes! 🌅 ¿En qué puedo asistirte?',
      'buenas noches': '¡Buenas noches! 🌙 ¿Hay algo en lo que pueda ayudarte?',
      gracias: '¡De nada! 😊 Siempre estoy aquí para ayudar.',
      adiós: '¡Hasta luego! 👋 Que tengas un excelente día.',
    };

    const lowerMessage = userMessage.toLowerCase().trim();

    // Verificar si es un saludo simple
    for (const [key, response] of Object.entries(simpleResponses)) {
      if (lowerMessage.includes(key)) {
        return response;
      }
    }

    // Si no es un saludo simple, devolver null para usar la respuesta completa
    return null;
  }

  /**
   * Analiza el sentimiento del mensaje del usuario
   */
  analyzeSentiment(message: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = [
      'gracias',
      'excelente',
      'genial',
      'perfecto',
      'bueno',
      'bien',
      'feliz',
      'contento',
    ];
    const negativeWords = [
      'problema',
      'error',
      'malo',
      'terrible',
      'frustrado',
      'molesto',
      'triste',
      'enojado',
    ];

    const lowerMessage = message.toLowerCase();

    const positiveCount = positiveWords.filter((word) => lowerMessage.includes(word)).length;
    const negativeCount = negativeWords.filter((word) => lowerMessage.includes(word)).length;

    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';

    return 'neutral';
  }

  /**
   * Sugiere módulos relevantes basado en el mensaje del usuario
   */
  suggestRelevantModules(message: string): string[] {
    const moduleKeywords = {
      'Gestión de Usuarios': [
        'usuario',
        'usuarios',
        'persona',
        'empleado',
        'staff',
        'equipo',
        'rol',
        'roles',
        'permiso',
        'permisos',
        'acceso',
        'autenticación',
        'login',
        'sesión',
        'perfil',
      ],
      'Compras y Proveedores': [
        'compra',
        'compras',
        'proveedor',
        'proveedores',
        'solicitud',
        'solicitudes',
        'orden',
        'órdenes',
        'adquisición',
        'adquisiciones',
        'aprobación',
        'recepción',
      ],
      Inventario: [
        'inventario',
        'stock',
        'almacén',
        'almacenes',
        'existencia',
        'existencias',
        'movimiento',
        'movimientos',
        'transferencia',
        'transferencias',
        'conteo',
        'conteos',
        'ajuste',
        'ajustes',
        'entrada',
        'entradas',
        'salida',
        'salidas',
      ],
      Cotizaciones: [
        'cotización',
        'cotizaciones',
        'presupuesto',
        'presupuestos',
        'oferta',
        'ofertas',
        'precio',
        'precios',
        'tarifa',
        'tarifas',
        'validez',
        'conversión',
      ],
      'Productos y Servicios': [
        'producto',
        'productos',
        'servicio',
        'servicios',
        'catálogo',
        'catálogos',
        'item',
        'items',
        'variante',
        'variantes',
        'unidad',
        'unidades',
        'medida',
      ],
      Notificaciones: [
        'notificación',
        'notificaciones',
        'alerta',
        'alertas',
        'aviso',
        'avisos',
        'mensaje',
        'mensajes',
        'suscripción',
        'suscripciones',
        'tiempo real',
      ],
      Documentos: [
        'documento',
        'documentos',
        'archivo',
        'archivos',
        'pdf',
        'imagen',
        'imágenes',
        'versión',
        'versiones',
        'metadatos',
        'permisos',
      ],
      Pagos: [
        'pago',
        'pagos',
        'factura',
        'facturas',
        'cobro',
        'cobros',
        'dinero',
        'transacción',
        'transacciones',
        'emisión',
        'registro',
        'conciliación',
      ],
      Reportes: [
        'reporte',
        'reportes',
        'estadística',
        'estadísticas',
        'análisis',
        'análisis',
        'gráfico',
        'gráficos',
        'métrica',
        'métricas',
        'filtro',
        'filtros',
        'exportación',
      ],
      Chat: [
        'chat',
        'mensaje',
        'mensajes',
        'conversación',
        'conversaciones',
        'menciones',
        'hilos',
        'etiqueta',
        'etiquetas',
        'comunicación',
      ],
    };

    const lowerMessage = message.toLowerCase();
    const relevantModules: string[] = [];

    for (const [module, keywords] of Object.entries(moduleKeywords)) {
      if (keywords.some((keyword) => lowerMessage.includes(keyword))) {
        relevantModules.push(module);
      }
    }

    return relevantModules;
  }
}
