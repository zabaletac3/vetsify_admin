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

## Sistema de Commits (Conventional Commits)

El proyecto utiliza **Commitizen**, **Commitlint** y **Husky** para mantener un estandar en los mensajes de commit.

### Como usar

**Opcion 1 - Commit interactivo (Recomendado):**
```bash
pnpm commit
```
Este comando abrira un asistente interactivo donde podras seleccionar:
- Tipo de cambio (feat, fix, docs, etc.)
- Scope (opcional)
- Descripcion corta
- Descripcion larga (opcional)
- Breaking changes (si aplica)
- Issues relacionados (si aplica)

**Opcion 2 - Commit manual (validado):**
```bash
git commit -m "feat: agregar boton de login"
```
El mensaje sera validado automaticamente por commitlint.

### Tipos de Commit

- `feat`: Nueva funcionalidad
- `fix`: Correccion de bug
- `docs`: Documentacion
- `style`: Cambios de formato (espacios, comas, etc.)
- `refactor`: Refactorizacion de codigo
- `perf`: Mejoras de rendimiento
- `test`: Tests
- `chore`: Tareas de mantenimiento

### Ejemplos

```bash
feat(auth): agregar formulario de login
fix(api): corregir error en endpoint de usuarios
docs(readme): actualizar instrucciones de instalacion
```

### Hooks Git

- **pre-commit**: Ejecuta lint-staged (ESLint + Prettier) en archivos staged
- **commit-msg**: Valida el formato del mensaje con commitlint

## Licencia

MIT