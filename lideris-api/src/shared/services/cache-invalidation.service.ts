import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PermissionsCacheProvider } from '@shared/providers/permissions-cache.provider';

@Injectable()
export class CacheInvalidationService {
  private readonly logger = new Logger(CacheInvalidationService.name);

  constructor(
    private permissionsCache: PermissionsCacheProvider,
    private eventEmitter: EventEmitter2,
  ) {
    this.setupEventListeners();
  }

  private setupEventListeners() {
    // Escuchar eventos de actualización de permisos
    this.eventEmitter.on('user.permissions.updated', (data: { userId: string }) => {
      this.invalidateUserPermissions(data.userId);
    });

    // Escuchar eventos de actualización de usuario
    this.eventEmitter.on('user.updated', (data: { userId: string }) => {
      this.invalidateUserCache(data.userId);
    });

    // Escuchar eventos de cambio de rol
    this.eventEmitter.on('user.role.changed', (data: { userId: string }) => {
      this.invalidateUserCache(data.userId);
    });

    // Escuchar eventos de cambio de posición
    this.eventEmitter.on('user.position.changed', (data: { userId: string }) => {
      this.invalidateUserCache(data.userId);
    });

    // Escuchar evento de modificacion de permisos de la posicion
    this.eventEmitter.on('position.permissions.changed', () => {
      this.invalidateAllCache();
    });
  }

  /**
   * Invalida el caché de permisos de un usuario específico
   * @param userId - ID del usuario
   */
  async invalidateUserPermissions(userId: string): Promise<void> {
    try {
      await this.permissionsCache.invalidateUserPermissions(userId);
      this.logger.log(`Caché de permisos invalidado para usuario: ${userId}`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché de permisos para usuario ${userId}:`, error);
    }
  }

  /**
   * Invalida todo el caché de un usuario
   * @param userId - ID del usuario
   */
  async invalidateUserCache(userId: string): Promise<void> {
    try {
      await this.permissionsCache.invalidateUserCache(userId);
      this.logger.log(`Caché completo invalidado para usuario: ${userId}`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché completo para usuario ${userId}:`, error);
    }
  }

  /**
   * Invalida el caché de TODOS los usuarios
   */
  async invalidateAllCache(): Promise<void> {
    try {
      await this.permissionsCache.invalidateAllCache();
      this.logger.log(`Caché de TODOS los usuarios invalidado`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché de TODOS los usuarios:`, error);
    }
  }

  /**
   * Invalida el caché de múltiples usuarios
   * @param userIds - Array de IDs de usuarios
   */
  async invalidateMultipleUsers(userIds: string[]): Promise<void> {
    try {
      await Promise.all(userIds.map((userId) => this.invalidateUserCache(userId)));
      this.logger.log(`Caché invalidado para ${userIds.length} usuarios`);
    } catch (error) {
      this.logger.error(`Error al invalidar caché para múltiples usuarios:`, error);
    }
  }

  /**
   * Emite un evento para invalidar permisos de un usuario
   * @param userId - ID del usuario
   */
  emitUserPermissionsUpdated(userId: string): void {
    this.eventEmitter.emit('user.permissions.updated', { userId });
  }

  /**
   * Emite un evento para invalidar datos de un usuario
   * @param userId - ID del usuario
   */
  emitUserUpdated(userId: string): void {
    this.eventEmitter.emit('user.updated', { userId });
  }

  /**
   * Emite un evento para invalidar caché por cambio de rol
   * @param userId - ID del usuario
   */
  emitUserRoleChanged(userId: string): void {
    this.eventEmitter.emit('user.role.changed', { userId });
  }

  /**
   * Emite un evento para invalidar caché por cambio de posición
   * @param userId - ID del usuario
   */
  emitUserPositionChanged(userId: string): void {
    this.eventEmitter.emit('user.position.changed', { userId });
  }

  /**
   * Emite un evento para invalidar caché de todos los usuarios por cambio de permisos de la posición
   */
  emitPositionPermissionsChanged(): void {
    console.log('EMIT POSITION PERMISSIONS CHANGED ---------------------->');
    this.eventEmitter.emit('position.permissions.changed');
  }
}
