export enum ChatMessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  AUDIO = 'audio',
  VIDEO = 'video',
  SYSTEM = 'system',
  AI_RESPONSE = 'ai_response',
  COMMAND = 'command',
}

export enum ChatMessageStatus {
  SENDING = 'sending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
}

/**
    PORFAVOR LEER CLARAMENTE PARA QUE FUNCIONA CADA TIPO DE CHAT
*/
export enum ChatRoomType {
  PRIVATE = 'private', // chat privado entre dos usuarios
  GROUP = 'group', // groupo de usuarios organizados por un administrador
  PUBLIC = 'public', // grupo de usuarios publico sin restricciones
  IA_ASSISTANT = 'ia_assistant', // grupo de usuarios con un asistente IA
}
