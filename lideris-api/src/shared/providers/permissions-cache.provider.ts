import { Injectable, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';

@Injectable()
export class PermissionsCacheProvider {
  private readonly logger = new Logger(PermissionsCacheProvider.name);
  private readonly CACHE_TTL = 300; // 5 minutos en segundos
  private readonly PERMISSIONS_PREFIX = 'user_permissions:';
  private readonly USER_DATA_PREFIX = 'user_data:';

  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  /**
   * Obtiene los permisos del usuario desde el caché
   * @param userId - ID del usuario
   * @returns Permisos del usuario o null si no están en caché
   */
  async getUserPermissions(userId: string): Promise<any[] | null> {
    try {
      const cacheKey = `${this.PERMISSIONS_PREFIX}${userId}`;
      const startTime = Date.now();

      const permissions = await this.cacheManager.get<any[]>(cacheKey);
      const cacheTime = Date.now() - startTime;

      if (permissions && Array.isArray(permissions)) {
        this.logger.debug(
          `[CACHE HIT] Permisos encontrados en caché para usuario: ${userId} (${cacheTime}ms)`,
        );

        return permissions;
      }

      this.logger.debug(
        `[CACHE MISS] Permisos no encontrados en caché para usuario: ${userId} (${cacheTime}ms)`,
      );

      return null;
    } catch (error) {
      this.logger.error(`Error al obtener permisos del caché para usuario ${userId}:`, error);

      return null;
    }
  }

  /**
   * Guarda los permisos del usuario en el caché
   * @param userId - ID del usuario
   * @param permissions - Permisos del usuario
   */
  async setUserPermissions(userId: string, permissions: any[]): Promise<void> {
    try {
      if (!permissions || !Array.isArray(permissions)) {
        this.logger.warn(`Permisos inválidos para usuario ${userId}, no se guardarán en caché`);

        return;
      }

      const cacheKey = `${this.PERMISSIONS_PREFIX}${userId}`;
      const startTime = Date.now();

      await this.cacheManager.set(cacheKey, permissions, this.CACHE_TTL * 1000);
      const setTime = Date.now() - startTime;

      this.logger.debug(
        `[CACHE SET] Permisos guardados en caché para usuario: ${userId} (${setTime}ms)`,
      );
    } catch (error) {
      this.logger.error(`Error al guardar permisos en caché para usuario ${userId}:`, error);
    }
  }

  /**
   * Obtiene los datos completos del usuario desde el caché
   * @param userId - ID del usuario
   * @returns Datos del usuario o null si no están en caché
   */
  async getUserData(userId: string): Promise<any | null> {
    try {
      const cacheKey = `${this.USER_DATA_PREFIX}${userId}`;
      const startTime = Date.now();

      const userData = await this.cacheManager.get<any>(cacheKey);
      const cacheTime = Date.now() - startTime;

      if (userData) {
        this.logger.debug(
          `[CACHE HIT] Datos de usuario encontrados en caché: ${userId} (${cacheTime}ms)`,
        );

        return userData;
      }

      this.logger.debug(
        `[CACHE MISS] Datos de usuario no encontrados en caché: ${userId} (${cacheTime}ms)`,
      );

      return null;
    } catch (error) {
      this.logger.error(`Error al obtener datos del usuario del caché ${userId}:`, error);

      return null;
    }
  }

  /**
   * Guarda los datos completos del usuario en el caché
   * @param userId - ID del usuario
   * @param userData - Datos del usuario
   */
  async setUserData(userId: string, userData: any): Promise<void> {
    try {
      const cacheKey = `${this.USER_DATA_PREFIX}${userId}`;
      const startTime = Date.now();

      await this.cacheManager.set(cacheKey, userData, this.CACHE_TTL * 1000);
      const setTime = Date.now() - startTime;

      this.logger.debug(
        `[CACHE SET] Datos de usuario guardados en caché: ${userId} (${setTime}ms)`,
      );
    } catch (error) {
      this.logger.error(`Error al guardar datos del usuario en caché ${userId}:`, error);
    }
  }

  /**
   * Invalida el caché de un usuario específico
   * @param userId - ID del usuario
   */
  async invalidateUserCache(userId: string): Promise<void> {
    try {
      console.log('INVALIDATE USER CACHE ->', userId);
      const permissionsKey = `${this.PERMISSIONS_PREFIX}${userId}`;
      const userDataKey = `${this.USER_DATA_PREFIX}${userId}`;

      await Promise.all([
        this.cacheManager.del(permissionsKey),
        this.cacheManager.del(userDataKey),
      ]);

      this.logger.debug(`Caché invalidado para usuario: ${userId}`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché para usuario ${userId}:`, error);
    }
  }

  /**
   * Invalida el caché de TODOS los usuarios usando Promise.all
   */
  async invalidateAllCache(): Promise<void> {
    try {
      // Obtenemos todos los user IDs que están en cache
      const userIds = await this.getAllCachedUserIds();

      if (userIds.length === 0) {
        this.logger.debug('No hay usuarios en cache para invalidar');

        return;
      }

      // Preparamos TODAS las keys a eliminar
      const allKeysToDelete: string[] = [];

      userIds.forEach((userId) => {
        allKeysToDelete.push(
          `${this.PERMISSIONS_PREFIX}${userId}`,
          `${this.USER_DATA_PREFIX}${userId}`,
        );
      });

      // Eliminamos TODAS las keys de una vez con Promise.all
      await Promise.all(allKeysToDelete.map((key) => this.cacheManager.del(key)));

      this.logger.debug(
        `Caché invalidado para ${userIds.length} usuarios (${allKeysToDelete.length} keys)`,
      );
    } catch (error) {
      this.logger.error(`Error al invalidar caché para todos los usuarios:`, error);
    }
  }

  /**
   * Invalida el caché de permisos de un usuario específico
   * @param userId - ID del usuario
   */
  async invalidateUserPermissions(userId: string): Promise<void> {
    try {
      console.log('INVALIDATE USER PERMISSIONS ->', userId);
      const permissionsKey = `${this.PERMISSIONS_PREFIX}${userId}`;

      await this.cacheManager.del(permissionsKey);
      this.logger.debug(`Caché de permisos invalidado para usuario: ${userId}`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché de permisos para usuario ${userId}:`, error);
    }
  }

  /**
   * Verifica si un usuario tiene un permiso específico usando caché
   * @param userId - ID del usuario
   * @param resource - Recurso requerido
   * @param action - Acción requerida
   * @returns true si el usuario tiene el permiso, false en caso contrario
   */
  async userHasPermission(userId: string, resource: string, action: string): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId);

      if (!permissions) {
        return false;
      }

      return permissions.some(
        (permission) => permission.parentId?.name === resource && permission.action === action,
      );
    } catch (error) {
      this.logger.error(`Error al verificar permiso para usuario ${userId}:`, error);

      return false;
    }
  }

  /**
   * Verifica el estado del caché y retorna estadísticas
   */
  async getCacheStats(): Promise<{ status: string; ttl: number; prefix: string }> {
    try {
      return {
        status: 'active',
        ttl: this.CACHE_TTL,
        prefix: this.USER_DATA_PREFIX,
      };
    } catch (error) {
      this.logger.error('Error al obtener estadísticas del caché:', error);

      return {
        status: 'error',
        ttl: 0,
        prefix: '',
      };
    }
  }

  /**
   * Prueba la conectividad del caché
   */
  async testCacheConnection(): Promise<boolean> {
    try {
      const testKey = 'cache_test_key';
      const testValue = 'test_value';

      await this.cacheManager.set(testKey, testValue, 1000);
      const retrieved = await this.cacheManager.get(testKey);

      await this.cacheManager.del(testKey);

      return retrieved === testValue;
    } catch (error) {
      this.logger.error('Error al probar la conectividad del caché:', error);

      return false;
    }
  }

  /**
   * Obtiene todos los IDs de usuario que tienen cache activo
   */
  private async getAllCachedUserIds(): Promise<string[]> {
    try {
      const allKeys = await this.getAllCacheKeys();

      // Extraemos los user IDs de las keys
      const userIds = allKeys
        .filter(
          (key) => key.startsWith(this.PERMISSIONS_PREFIX) || key.startsWith(this.USER_DATA_PREFIX),
        )
        .map((key) => {
          if (key.startsWith(this.PERMISSIONS_PREFIX)) {
            return key.replace(this.PERMISSIONS_PREFIX, '');
          } else {
            return key.replace(this.USER_DATA_PREFIX, '');
          }
        });

      // Eliminamos duplicados
      return [...new Set(userIds)];
    } catch (error) {
      this.logger.error('Error obteniendo user IDs del cache:', error);

      return [];
    }
  }

  /**
   * Método para obtener todas las keys del cache
   */
  private async getAllCacheKeys(): Promise<string[]> {
    try {
      const store = (this.cacheManager as any).store;

      if (store && typeof store.keys === 'function') {
        return await store.keys();
      }

      if (store && store.cache instanceof Map) {
        return Array.from(store.cache.keys());
      }

      if (store && typeof store.cache === 'object' && store.cache !== null) {
        return Object.keys(store.cache);
      }

      return [];
    } catch (error) {
      this.logger.error('Error obteniendo keys del cache:', error);

      return [];
    }
  }
}
