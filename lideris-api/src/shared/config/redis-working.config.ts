import { CacheModuleOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';

// Configuración que funciona con cache-manager-redis-yet
export const redisWorkingConfig: CacheModuleOptions = {
  isGlobal: true,
  store: redisStore as any,
  host: process.env.REDIS_HOST_NAME || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'),
  ttl: parseInt(process.env.CACHE_TTL || '300') * 1000, // Convertir a milisegundos
  max: 1000, // Máximo 1000 elementos en caché
};

// Configuración de fallback a memoria si Redis no está disponible
export const memoryConfig: CacheModuleOptions = {
  isGlobal: true,
  store: 'memory',
  ttl: parseInt(process.env.CACHE_TTL || '300') * 1000,
  max: 1000,
};
