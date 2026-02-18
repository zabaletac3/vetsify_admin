import { ParentScope } from '@shared/enum/position.enum';

/**
 * Interfaz para el filtro ABAC (Attribute-Based Access Control)
 * Define las reglas de filtrado basadas en el scope del usuario
 */
export interface AbacFilter {
  /**
   * Filtro para scope 'all' - acceso completo sin restricciones
   */
  all?: Record<string, any>;

  /**
   * Filtro para scope 'own' - solo recursos propios del usuario
   */
  own?: {
    userId: string;
    [key: string]: any;
  };

  /**
   * Filtro para scope 'company' - recursos de la empresa del usuario
   */
  company?: {
    companyId: string;
    [key: string]: any;
  };

  /**
   * Filtro para scope 'department' - recursos del departamento del usuario
   */
  department?: {
    departmentId: string;
    companyId: string;
    [key: string]: any;
  };

  /**
   * Filtro para scope 'area' - recursos del área del usuario
   */
  area?: {
    areaId: string;
    companyId: string;
    [key: string]: any;
  };
}

/**
 * Interfaz para las reglas de filtrado por recurso
 */
export interface ResourceFilterRules {
  [resourceName: string]: {
    [scope in ParentScope]?: (userData: any) => Record<string, any>;
  };
}

/**
 * Interfaz para los datos del usuario necesarios para generar filtros
 */
export interface UserDataForAbac {
  _id: string;
  companySelected?: {
    _id: string;
  };
  position?: Array<{
    _id: string;
    companyId: string;
    departmentId?: string;
    areaId?: string;
    parentScopes?: Array<{
      parentId: {
        _id: string;
        name: string;
      };
      companyId: string;
      scope: ParentScope;
    }>;
  }>;
}
