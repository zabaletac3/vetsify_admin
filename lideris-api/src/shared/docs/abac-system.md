# Sistema ABAC (Attribute-Based Access Control)

## Descripción

El sistema ABAC implementa control de acceso basado en atributos, permitiendo filtrar datos según el scope definido en los `parentScopes` de la posición del usuario.

## Componentes

### 1. Interfaz AbacFilter (`src/shared/interfaces/abac-filter.interface.ts`)

Define la estructura del filtro ABAC con diferentes scopes:

- `all`: Acceso completo sin restricciones
- `own`: Solo recursos propios del usuario
- `company`: Recursos de la empresa del usuario
- `department`: Recursos del departamento del usuario
- `area`: Recursos del área del usuario

### 2. Servicio AbacFilterService (`src/shared/services/abac-filter.service.ts`)

Genera filtros dinámicos basados en:
- Los `parentScopes` de la posición del usuario
- El recurso al que se está accediendo
- Las reglas de filtrado configuradas

### 3. Decorador AbacFilter (`src/shared/decorators/abac-filter.decorator.ts`)

Facilita el acceso al filtro ABAC en los controladores.

### 4. Middleware de Permisos

Modificado para generar automáticamente el filtro ABAC y agregarlo a la request.

## Uso en Controladores

```typescript
import { Controller, Get, Query } from '@nestjs/common';
import { AbacFilter } from '@shared/decorators/abac-filter.decorator';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';

@Controller('suppliers')
export class SuppliersController {
  
  @Get()
  async getSuppliers(
    @Query() queryParams: any,
    @AbacFilter() abacFilter: AbacFilterInterface,
  ) {
    // El filtro ABAC se aplica automáticamente
    const filter = this.buildMongoFilter(abacFilter, queryParams);
    
    // Aplicar en la consulta a la base de datos
    const suppliers = await this.suppliersService.find(filter);
    
    return suppliers;
  }

  private buildMongoFilter(abacFilter: AbacFilterInterface, queryParams: any): any {
    let mongoFilter = { ...queryParams };

    // Aplicar filtro basado en el scope activo
    if (abacFilter.all) {
      return mongoFilter; // Sin restricciones
    }

    if (abacFilter.own) {
      mongoFilter = { ...mongoFilter, ...abacFilter.own };
    }

    if (abacFilter.company) {
      mongoFilter = { ...mongoFilter, ...abacFilter.company };
    }

    if (abacFilter.department) {
      mongoFilter = { ...mongoFilter, ...abacFilter.department };
    }

    if (abacFilter.area) {
      mongoFilter = { ...mongoFilter, ...abacFilter.area };
    }

    return mongoFilter;
  }
}
```

## Configuración de Reglas de Filtrado

Para agregar reglas de filtrado para un nuevo recurso:

```typescript
// En el servicio AbacFilterService
this.abacFilterService.addResourceRules('nuevo-recurso', {
  [ParentScope.ALL]: () => ({}),
  [ParentScope.OWN]: (userData) => ({ createdBy: userData._id }),
  [ParentScope.COMPANY]: (userData) => ({ 
    companyId: userData.companySelected?._id 
  }),
  [ParentScope.DEPARTMENT]: (userData) => {
    const currentPosition = this.getCurrentPosition(userData);
    return {
      companyId: userData.companySelected?._id,
      departmentId: currentPosition?.departmentId
    };
  },
  [ParentScope.AREA]: (userData) => {
    const currentPosition = this.getCurrentPosition(userData);
    return {
      companyId: userData.companySelected?._id,
      areaId: currentPosition?.areaId
    };
  },
});
```

## Flujo de Funcionamiento

1. **Autenticación**: El usuario se autentica y se obtiene su información con `parentScopes`
2. **Extracción de Recurso**: Se extrae el nombre del recurso de la URL de la request
3. **Generación de Filtro**: Se genera el filtro ABAC basado en el scope del recurso
4. **Inserción en Request**: El filtro se agrega a `req['abacFilter']`
5. **Uso en Controlador**: El controlador puede acceder al filtro usando el decorador `@AbacFilter()`

## Ejemplo de Datos

### Estructura de parentScopes en Position:
```json
{
  "parentScopes": [
    {
      "parentId": {
        "_id": "682e475c05514ceea72fac84",
        "name": "suppliers"
      },
      "companyId": "67fd2a95f8f66b591dc9b20d",
      "scope": "all",
      "_id": "68c2f34cfd83cb062471454e"
    }
  ]
}
```

### Filtro ABAC generado:
```json
{
  "all": {}
}
```

## Ventajas

- **Flexibilidad**: Fácil configuración de reglas por recurso
- **Escalabilidad**: Soporte para múltiples scopes y recursos
- **Mantenibilidad**: Código centralizado y reutilizable
- **Seguridad**: Filtrado automático basado en permisos del usuario
