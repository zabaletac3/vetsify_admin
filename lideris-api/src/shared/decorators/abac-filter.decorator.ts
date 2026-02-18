import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';

/**
 * Decorador para obtener el filtro ABAC de la request
 * Uso: @AbacFilter() abacFilter: AbacFilterInterface
 */
export const AbacFilter = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AbacFilterInterface => {
    const request = ctx.switchToHttp().getRequest();

    return request.abacFilter || {};
  },
);
