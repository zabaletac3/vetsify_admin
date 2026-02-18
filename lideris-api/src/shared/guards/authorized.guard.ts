import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTHORIZED_KEY } from '@shared/decorators/authorized.decorator';
import { UsersService } from 'src/modules/users/users.service';

/**
 * Guard simple que valida si el usuario tiene permiso "authorized"
 *
 * Solo se ejecuta en métodos que tengan el decorador @Authorized()
 * Verifica que el usuario (obtenido en el middleware) tenga el permiso
 * "authorized" en su posición actual.
 */
@Injectable()
export class AuthorizedGuard implements CanActivate {
  private readonly logger = new Logger(AuthorizedGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly userService: UsersService,
  ) {}

  /**
   * Valida si el usuario tiene permiso "authorized"
   * @param context - Contexto de ejecución de NestJS
   * @returns true si tiene permiso, false en caso contrario
   */
  canActivate(context: ExecutionContext): boolean {
    // Verificar si el método tiene el decorador @Authorized
    const isAuthorizedRequired = this.reflector.getAllAndOverride<boolean>(AUTHORIZED_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Si no requiere autorización, permitir acceso
    if (!isAuthorizedRequired) {
      return true;
    }

    // Obtener el usuario de la request (ya procesado por el middleware)
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      this.logger.warn('Usuario no encontrado en la request');
      throw new ForbiddenException('USER_UNAUTHORIZED');
    }

    // Verificar si el usuario tiene el permiso "authorized"
    const hasAuthorizedPermission = this.checkAuthorizedPermission(user);

    if (!hasAuthorizedPermission) {
      this.logger.warn(`Usuario ${user._id || user.id} no tiene permiso 'authorized'`);
      throw new ForbiddenException('USER_UNAUTHORIZED_PERMISSION');
    }

    this.logger.debug(`Usuario ${user._id || user.id} autorizado correctamente`);

    return true;
  }

  /**
   * Verifica si el usuario tiene el permiso "authorized" en su posición
   * @param user - Usuario obtenido del middleware
   * @returns true si tiene el permiso, false en caso contrario
   */
  private checkAuthorizedPermission(user: any): boolean {
    try {
      const positionPermissions = user.position.flatMap((position: any) => position.permissions);

      const userPermissions = user.permissions || [];

      const finalPermissions = new Set([...positionPermissions, ...userPermissions]);

      // Combinar todos los permisos
      const allPermissions = Array.from(finalPermissions.values());

      // console.log('user', user);

      // console.log('allPermissions', allPermissions);

      // Verificar si tiene el permiso "authorized"
      const hasAuthorized = allPermissions.some((permission: any) => {
        // Verificar por acción "authorized"\

        // console.log('permission', permission.action === 'authorize');

        if (permission.action === 'authorize') {
          return true;
        }

        // Verificar por nombre del permiso si existe
        if (permission.name === 'authorize') {
          return true;
        }

        // Verificar por descripción si contiene "authorized"
        if (permission.description && permission.description.toLowerCase().includes('authorize')) {
          return true;
        }

        return false;
      });

      // this.logger.debug(
      //   `Permisos del usuario: ${JSON.stringify(allPermissions.map((p) => p.action || p.name))}`,
      // );
      // this.logger.debug(`Tiene permiso 'authorized': ${hasAuthorized}`);

      return hasAuthorized;
    } catch (error) {
      this.logger.error('Error al verificar permiso authorized:', error);

      return false;
    }
  }
}
