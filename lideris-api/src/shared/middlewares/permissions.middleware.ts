import {
  ForbiddenException,
  Injectable,
  Logger,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from 'src/modules/users/users.service';
import { User } from '@shared/schemas/user.schema';
import { CompanyDocument } from '@shared/schemas/company.schema';
import { ModulePermission } from '@shared/schemas/module-permission.schema';
import { PermissionsCacheProvider } from '@shared/providers/permissions-cache.provider';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { AbacFilterService } from '@shared/services/abac-filter.service';

import constants from '../../constants';

export interface UserRoleInterface {
  _id: string;
  name: string;
}

@Injectable()
export class PermissionsMiddleware implements NestMiddleware {
  private readonly logger = new Logger(PermissionsMiddleware.name);

  // Rutas públicas que no requieren autenticación
  publicRoutes: { path: string; method: string }[] = [
    // Rutas de autenticación
    { path: '/api/v1/auth/register-user', method: 'post' },
    { path: '/api/v1/auth/login-user', method: 'post' },
    { path: '/api/v1/auth/login-two-factor', method: 'post' },
    { path: '/api/v1/auth/recovery-password-request', method: 'post' },
    { path: '/api/v1/auth/change-password', method: 'post' },
    { path: '/api/v1/auth/verification-otp', method: 'post' },
    { path: '/api/v1/auth/change-password-request', method: 'post' },
    { path: '/api/v1/auth/resend-otp-by-email', method: 'post' },
    { path: '/api/v1/auth/google-login', method: 'post' },
    // { path: '/api/apps-parents', method: 'post' },
    // { path: '/api/v1/permissions', method: 'post' },
    // { path: '/api/v1/permissions/add-or-remove-permissions-to-position', method: 'patch' },
  ];

  // Rutas especiales que requieren autenticación pero no verificación de permisos
  specialRoutes: { path: string; method: string }[] = [
    { path: '/api/v1/users/change-password', method: 'post' },
    { path: '/api/v1/users/change-email', method: 'post' },
    { path: '/api/v1/users/new-email-request', method: 'post' },
    { path: '/api/v1/upload-files/upload-image', method: 'post' },
    { path: '/api/v1/upload-files/upload-file', method: 'post' },
  ];

  // Rutas que no requieren verificación de permisos
  // TODO: REMOVER CUANDO SE COMPLETE LA REFACTORIZACION DE PERMISOS Y SCOPEs
  noPermissionRoutes: string[] = [
    '/api/v1/area',
    '/api/v1/companies',
    '/api/v1/quotations',
    //'/api/v1/suppliers',
    '/api/v1/products',
    '/api/v1/service',
    '/api/v1/supplier-categories',
    '/api/v1/apps',
    '/api/v1/parents',
    '/api/v1/documents',
    '/api/v1/notes',
    '/api/v1/notifications',
    '/api/v1/permissions',
    '/api/v1/apps',
    '/api/v1/apps-parents',
    '/api/apps-parents',
    '/api/apps',
    '/api/v1/users',
    //TODO: REMOVER CUANDO SE COMPLETE LA REFACTORIZACION DE PERMISOS Y SCOPEs
    // '/api/v1/employees',
    '/api/v1/hierarchical-levels',
    '/api/v1/chats',
    '/api/v1/knowledge-base',
    '/api/v1/currency',
    '/api/v1/clinical-formats',
    '/api/v1/payments',
    '/api/v1/warehouse',
    '/api/v1/inventory',
    '/api/v1/evaluations',
    '/api/v1/templates',
    //TODO: REMOVER
    // '/api/v1/payment',
    '/api/v1/withholding',
  ];

  private readonly castingMethods = {
    GET: 'get',
    POST: 'create',
    PUT: 'update',
    DELETE: 'delete',
    PATCH: 'update',
  };

  constructor(
    private readonly userService: UsersService,
    private readonly jwtService: JwtService,
    private readonly permissionsCache: PermissionsCacheProvider,
    private readonly abacFilterService: AbacFilterService,
  ) {}

  /**
   * Middleware to check JWT authentication and user permissions
   * @param req - The request object
   * @param res - The response object
   * @param next - The next function in the middleware chain
   */
  async use(req: Request, res: Response, next: () => void) {
    const token = extractTokenFromHeader(req);

    // Check if the request is a public route (no authentication required)
    const isPublicRoute = this.publicRoutes.some(
      (route) =>
        req.originalUrl.startsWith(route.path.toLowerCase()) &&
        req.method.toLowerCase() === route.method,
    );

    // Skip middleware if it's a public route
    if (isPublicRoute) {
      return next();
    }

    // For all other routes, token is required
    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    try {
      // Verificar JWT token
      const payload = await this.jwtService.verifyAsync(token, {
        secret: constants.JWT_SECRET,
      });

      // Intentar obtener usuario desde caché primero
      let user = await this.permissionsCache.getUserData(payload.id);

      if (!user) {
        // Si no está en caché, obtener de la base de datos
        user = await this.userService.findByIdWithRolesAndPermissions(payload.id);

        if (!user) {
          throw new UnauthorizedException('User not found');
        }

        // Guardar usuario en caché para futuras consultas
        await this.permissionsCache.setUserData(payload.id, user);
      }

      // Agregar usuario a la request
      req['user'] = user;

      // Generar y agregar filtro ABAC basado en parentScopes
      const resource = this.extractResourceFromPath(req.originalUrl);

      if (resource) {
        const abacFilter = this.abacFilterService.generateAbacFilter(user, resource);

        console.log('ABAC FILTER ->', abacFilter);

        req['abacFilter'] = abacFilter;
        this.logger.debug(`ABAC filters generated for resources ${resource}:`, abacFilter);
      }

      // Valid special routes (no requieren verificación de permisos)
      if (
        this.specialRoutes.some(
          (route) =>
            req.originalUrl.startsWith(route.path.toLowerCase()) &&
            req.method.toLowerCase() === route.method,
        )
      ) {
        return next();
      }

      // TODO: REMOVER CUANDO SE COMPLETE LA REFACTORIZACION DE PERMISOS Y SCOPEs
      if (
        // Que contenga u texto similar a las rutas de no permission
        this.noPermissionRoutes.some((route) => req.originalUrl.includes(route.toLowerCase()))
      ) {
        return next();
      }

      // Verificar permisos usando caché
      const cachedPermissions = await this.permissionsCache.getUserPermissions(user._id || user.id);

      if (cachedPermissions) {
        // Usar permisos del caché
        const hasPermission = this.userHasPermission(cachedPermissions, {
          resource: this.extractResourceFromPath(req.originalUrl),
          action: this.castingMethods[req.method.toUpperCase()],
        });

        if (!hasPermission) {
          throw new ForbiddenException('Insufficient permissions to access this resource');
        }

        return next();
      }

      // Si no hay caché, usar permisos del usuario en la request
      if (user?.position?.permissions || user.permissions) {
        // Aplanar permisos de las posiciones
        const userPositionsPermissions = user.position
          ? user.position.flatMap((position) => position.permissions || [])
          : [];

        // Combinar todos los permisos en un solo array
        const permissions = [...userPositionsPermissions, ...(user.permissions || [])];

        // Guardar permisos en caché para futuras consultas
        await this.permissionsCache.setUserPermissions(user._id || user.id, permissions);

        const hasPermission = this.userHasPermission(permissions, {
          resource: this.extractResourceFromPath(req.originalUrl),
          action: this.castingMethods[req.method.toUpperCase()],
        });

        if (!hasPermission) {
          throw new ForbiddenException('Insufficient permissions to access this resource');
        }

        return next();
      }

      // Si no hay permisos disponibles, denegar acceso
      throw new ForbiddenException('Insufficient permissions to access this resource');
    } catch (error) {
      this.logger.error(`Authentication/Permission check failed: ${error.message}`);
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid token');
    }
  }

  /**
   * Extract the resource from the request path
   * @param path - The request path
   * @returns The resource
   */
  private extractResourceFromPath(path: string): string {
    const parts = path.split('?')[0].split('/').filter(Boolean);

    return parts[2] ?? '';
  }

  /**
   * Select the company the user is currently accessing
   * @param user - The user
   * @param req - The request object
   * @returns The selected company
   */
  private selectCompany(user: User, req: Request): CompanyDocument {
    const companies = user.companies as unknown as CompanyDocument[];

    if (!companies || companies.length === 0) {
      throw new ForbiddenException('User does not have any company assigned');
    }

    if (companies.length === 1) {
      return companies[0];
    }

    const companyIdHeader = req.header('company-id');

    if (!companyIdHeader) {
      throw new ForbiddenException(
        'You must provide company-id in headers when user is linked to multiple companies',
      );
    }

    const selectedCompany = companies.find(
      (company) => String(company._id) === String(companyIdHeader),
    );

    if (!selectedCompany) {
      throw new ForbiddenException(
        'User does not have access to the company specified by company-id',
      );
    }

    return selectedCompany;
  }

  /**
   * Check if the user has access to the module
   * @param resource - The resource
   * @param modules - The modules
   * @returns True if the user has access to the module, false otherwise
   */
  private userHasModulePermission(resource: string, modules: ModulePermission[]): boolean {
    const resourceKey = `${resource}-module`;

    return modules.some((module) => module.key === resourceKey);
  }

  /**
   * Check if the user has access to the resource
   * @param action - The action
   * @param resource - The resource
   * @param permissions - The permissions
   * @param companyId - The company ID
   * @returns True if the user has access to the resource, false otherwise
   */
  private userHasAccess(action: string, resource: string, permissions: any[]): boolean {
    return permissions.some(
      (perm) => perm.action === action && String(perm.parentId.name) === resource,
    );
  }

  /**
   * Check if the user has permission for a specific resource and action
   * @param userPermissions - The user permissions
   * @param requiredPermission - The required permission
   * @returns True if the user has permission, false otherwise
   */
  private userHasPermission(
    userPermissions: any[],
    requiredPermission: { resource: string; action: string },
  ): boolean {
    return userPermissions?.some(
      (permission) =>
        permission.parentId.name === requiredPermission.resource &&
        permission.action === requiredPermission.action,
    );
  }
}
