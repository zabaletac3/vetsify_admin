# Vetsify Admin Template

Template de dashboard basado en la arquitectura de Lideris.

## Caracteristicas

- **Next.js 16** con App Router
- **React 19**
- **Tailwind CSS v4**
- **shadcn/ui** con estructura atomic design (atoms/molecules/organisms/templates)
- **Redux Toolkit** con persistencia (redux-persist)
- **next-themes** para modo oscuro/claro
- **TypeScript** configurado
- **DM Sans** como fuente principal
- Sistema de **variables CSS dinamicas** para theming

## Estructura de Carpetas

```
src/
  app/                    # App Router de Next.js
    (routes)/             # Rutas agrupadas
      auth/               # Autenticacion
    layout.tsx            # Layout principal
    page.tsx              # Pagina de inicio
    providers.tsx         # Providers de la aplicacion
    globals.css           # Estilos globales
  components/
    ui/                   # Componentes UI (shadcn)
      atoms/              # Componentes atomicos (button, badge, etc.)
      molecules/          # Componentes moleculares
      organisms/          # Componentes organismos
      templates/          # Templates de pagina
      layouts/            # Layouts reutilizables
  contexts/               # Contextos de React
  hooks/                  # Custom hooks
  lib/                    # Utilidades y helpers
  state/                  # Redux store y slices
  styles/                 # Estilos adicionales
  types/                  # Tipos TypeScript
```

## Scripts Disponibles

```bash
# Desarrollo
pnpm dev

# Build
pnpm build

# Lint
pnpm lint

# Formatear codigo
pnpm format

# Tests
pnpm test
pnpm test:watch
pnpm test:coverage
```

## Instalacion

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor de desarrollo
pnpm dev
```

## Configuracion

El proyecto utiliza:
- **next.config.ts** para configuracion de Next.js
- **tailwind.config.ts** para configuracion de Tailwind
- **tsconfig.json** con path aliases (@/*)
- **components.json** configuracion de shadcn/ui

## Sistema de Theming

El proyecto utiliza variables CSS dinamicas para soportar temas light/dark:
- Variables en `:root` para tema claro
- Variables en `.dark` para tema oscuro
- Todas las variables usan el prefijo `--dynamic-*`

## Licencia

MIT