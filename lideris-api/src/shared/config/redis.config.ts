import { CacheModuleOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';

export const redisConfig: CacheModuleOptions = {
  isGlobal: true,
  store: redisStore as any,
  host: process.env.REDIS_HOST_NAME || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'),
  ttl: parseInt(process.env.CACHE_TTL || '300') * 1000, // Convertir a milisegundos
};
