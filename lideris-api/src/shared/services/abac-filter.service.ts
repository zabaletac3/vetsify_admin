import { Injectable, Logger } from '@nestjs/common';
import { ParentScope } from '@shared/enum/position.enum';
import {
  AbacFilter,
  ResourceFilterRules,
  UserDataForAbac,
} from '@shared/interfaces/abac-filter.interface';

@Injectable()
export class AbacFilterService {
  private readonly logger = new Logger(AbacFilterService.name);

  /**
   * Reglas de filtrado por recurso y scope
   * Define cómo se debe filtrar cada recurso según el scope del usuario
   */
  private readonly resourceFilterRules: ResourceFilterRules = {
    // Ejemplo para el recurso 'suppliers'
    suppliers: {
      [ParentScope.ALL]: () => ({}), // Sin filtros, acceso completo
      [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          departmentId: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          areaId: currentPosition?.areaId,
        };
      },
    },
    // Reglas para el recurso 'pre-purchase-order'
    'pre-purchase-orders': {
      [ParentScope.ALL]: () => ({}), // Sin filtros, acceso completo
      [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          departmentId: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          areaId: currentPosition?.areaId,
        };
      },
    },
    'purchase-order': {
      [ParentScope.ALL]: () => ({}), // Sin filtros, acceso completo
      [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          responsibleDepartment: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          areaId: currentPosition?.areaId,
        };
      },
    },
    'purchase-requests': {
      [ParentScope.ALL]: () => ({}), // Sin filtros, acceso completo
      [ParentScope.OWN]: (userData) => ({ requestBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          department: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          area: currentPosition?.areaId,
        };
      },
    },
    users: {
      [ParentScope.ALL]: () => ({}),
      [ParentScope.OWN]: (userData) => ({ _id: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          department: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          area: currentPosition?.areaId,
        };
      },
    },
    // Ejemplo para el recurso 'products'
    products: {
      [ParentScope.ALL]: () => ({}),
      [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          departmentId: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          areaId: currentPosition?.areaId,
        };
      },
    },
    // Ejemplo para el recurso 'inventory'
    inventory: {
      [ParentScope.ALL]: () => ({}),
      [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
      [ParentScope.COMPANY]: (userData) => ({
        companyId: userData.companySelected?._id,
      }),
      [ParentScope.DEPARTMENT]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          departmentId: currentPosition?.departmentId,
        };
      },
      [ParentScope.AREA]: (userData) => {
        const currentPosition = this.getCurrentPosition(userData);

        return {
          companyId: userData.companySelected?._id,
          areaId: currentPosition?.areaId,
        };
      },
    },
    payments: (() => {
      const dueDateFilter = {
        dueDate: {
          $gte: new Date(),
          $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      };

      return {
        [ParentScope.ALL]: () => ({}),
        [ParentScope.OWN]: (userData) => ({
          createdBy: userData._id,
          ...dueDateFilter,
        }),
        [ParentScope.COMPANY]: (userData) => {
          return {
            companyId: userData.companySelected?._id,
            ...dueDateFilter,
          };
        },
        [ParentScope.DEPARTMENT]: (userData) => {
          return {
            companyId: userData.companySelected?._id,
            ...dueDateFilter,
          };
        },
        [ParentScope.AREA]: (userData) => {
          return {
            companyId: userData.companySelected?._id,
            ...dueDateFilter,
          };
        },
      };
    })(),
  };

  /**
   * Genera el filtro ABAC basado en los parentScopes del usuario
   * @param userData - Datos del usuario con posición y parentScopes
   * @param resourceName - Nombre del recurso al que se está accediendo
   * @returns Objeto con el filtro ABAC y el scope del usuario
   */
  generateAbacFilter(userData: UserDataForAbac, resourceName: string): Record<string, any> {
    try {
      const currentPosition = this.getCurrentPosition(userData);

      console.log('CURRENT POSITION', currentPosition);

      if (!currentPosition || !currentPosition.parentScopes) {
        this.logger.warn(`No position or parentScopes found for user ${userData._id}`);

        return this.getDefaultFilter(userData);
      }

      // Obtener el scope para el recurso específico
      const parentScope = this.getScopeForResource(currentPosition.parentScopes, resourceName);

      if (!parentScope) {
        this.logger.warn(`No scope found for resource ${resourceName} and user ${userData._id}`);

        return this.getDefaultFilter(userData);
      }

      // Obtener las reglas de filtrado para el recurso
      const resourceRules = this.resourceFilterRules[resourceName];

      if (!resourceRules || !resourceRules[parentScope]) {
        this.logger.warn(
          `No filter rules found for resource ${resourceName} and scope ${parentScope}`,
        );

        return this.getDefaultFilter(userData);
      }

      // Generar el filtro específico para el scope
      const filterGenerator = resourceRules[parentScope];
      const specificFilter = filterGenerator(userData);

      // Crear el objeto AbacFilter
      const abacFilter: AbacFilter = {};

      (abacFilter as any)[parentScope] = specificFilter;

      this.logger.debug(
        `Generated ABAC filter for user ${userData._id}, resource ${resourceName}, scope ${parentScope}:`,
        abacFilter,
      );

      console.log('ABAC FILTER', abacFilter[parentScope]);

      return abacFilter[parentScope];
    } catch (error) {
      this.logger.error(`Error generating ABAC filter: ${error.message}`, error.stack);

      return this.getDefaultFilter(userData);
    }
  }

  /**
   * Obtiene la posición actual del usuario basada en la empresa seleccionada
   * @param userData - Datos del usuario
   * @returns La posición actual o null si no se encuentra
   */
  private getCurrentPosition(userData: UserDataForAbac) {
    if (!userData.position || !userData.companySelected) {
      return null;
    }

    return userData.position.find(
      (position) => String(position.companyId) === String(userData.companySelected?._id),
    );
  }

  /**
   * Obtiene el scope para un recurso específico
   * @param parentScopes - Array de parentScopes de la posición
   * @param resourceName - Nombre del recurso
   * @returns El scope del recurso o null si no se encuentra
   */
  private getScopeForResource(parentScopes: any[], resourceName: string): ParentScope | null {
    const parentScope = parentScopes.find((ps) => ps.parentId?.name === resourceName);

    return parentScope?.scope || null;
  }

  /**
   * Obtiene un filtro por defecto cuando no se puede determinar el scope específico
   * @param userData - Datos del usuario
   * @returns Filtro por defecto (generalmente restringido a la empresa)
   */
  private getDefaultFilter(userData: UserDataForAbac): any {
    return {
      company: {
        companyId: userData.companySelected?._id || '',
      },
    }[ParentScope.COMPANY];
  }

  /**
   * Agrega reglas de filtrado para un nuevo recurso
   * @param resourceName - Nombre del recurso
   * @param rules - Reglas de filtrado para cada scope
   */
  addResourceRules(resourceName: string, rules: ResourceFilterRules[string]): void {
    this.resourceFilterRules[resourceName] = rules;
    this.logger.log(`Added filter rules for resource: ${resourceName}`);
  }

  /**
   * Obtiene todas las reglas de filtrado disponibles
   * @returns Las reglas de filtrado actuales
   */
  getResourceRules(): ResourceFilterRules {
    return this.resourceFilterRules;
  }
}
