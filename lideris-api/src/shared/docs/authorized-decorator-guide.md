# Decorador @Authorized - Guía de Uso

## ¿Qué es?

Un decorador súper simple que valida si el usuario tiene el permiso "authorized" en su posición actual.

## ¿Cómo funciona?

1. El middleware ya obtiene el usuario y sus permisos
2. El decorador `@Authorized()` verifica si tiene el permiso "authorized"
3. Si no lo tiene, devuelve error 403 Forbidden

## Instalación

### 1. Aplicar el Guard al controlador

```typescript
import { UseGuards } from '@nestjs/common';
import { AuthorizedGuard } from '@shared/guards/authorized.guard';

@Controller('suppliers')
@UseGuards(AuthorizedGuard) // Agregar esta línea
export class SuppliersController {
  // ... métodos
}
```

### 2. Agregar @Authorized() a los métodos que quieras proteger

```typescript
import { Authorized } from '@shared/decorators/authorized.decorator';

@Get(':id')
@Authorized() // Agregar esta línea
async getSupplierById(@Param('id') id: string) {
  return this.suppliersService.findSupplierById(id);
}
```

## Ejemplos de Uso

### Controlador Completo

```typescript
import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Authorized } from '@shared/decorators/authorized.decorator';
import { AuthorizedGuard } from '@shared/guards/authorized.guard';

@Controller('suppliers')
@UseGuards(AuthorizedGuard)
export class SuppliersController {
  
  // Método público - no necesita decorador
  @Get('public-list')
  async getPublicSuppliers() {
    return this.suppliersService.getPublicSuppliers();
  }

  // Método protegido - requiere permiso "authorized"
  @Get(':id')
  @Authorized()
  async getSupplierById(@Param('id') id: string) {
    return this.suppliersService.findSupplierById(id);
  }

  // Otro método protegido
  @Post('create')
  @Authorized()
  async createSupplier(@Body() dto: CreateSupplierDto) {
    return this.suppliersService.createSupplier(dto);
  }
}
```

## ¿Qué valida exactamente?

El decorador busca el permiso "authorized" en:

1. **Permisos de la posición** del usuario (`user.position.permissions`)
2. **Permisos directos** del usuario (`user.permissions`)

Busca por:
- `permission.action === 'authorized'`
- `permission.name === 'authorized'`
- `permission.description` que contenga "authorized"

## Ventajas

- ✅ **Súper simple** - solo una línea por método
- ✅ **No rompe nada** - funciona con tu middleware actual
- ✅ **Flexible** - aplicas solo donde quieras
- ✅ **Eficiente** - solo se ejecuta en métodos que lo requieren
- ✅ **Fácil de mantener** - código limpio y claro

## Migración Gradual

1. **Aplicar Guard** a un controlador
2. **Agregar @Authorized()** a los métodos que quieras proteger
3. **Probar** que funciona correctamente
4. **Repetir** en otros controladores

## Compatibilidad

- ✅ Funciona con tu middleware actual
- ✅ No interfiere con otros decoradores
- ✅ Mantiene el sistema de caché existente
- ✅ Compatible con ABAC y otros sistemas

## Troubleshooting

### Error: "Usuario no autenticado"
- Verificar que el middleware esté agregando `user` a la request

### Error: "No tienes permisos de autorización"
- Verificar que el usuario tenga el permiso "authorized" en su posición
- Revisar los logs para ver qué permisos tiene el usuario

### El decorador no funciona
- Verificar que el Guard esté aplicado al controlador
- Verificar que el decorador esté importado correctamente
