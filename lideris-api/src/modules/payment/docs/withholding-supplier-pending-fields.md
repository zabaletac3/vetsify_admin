# Campos pendientes en Supplier para WithholdingProcessor

**Fecha de análisis:** 2026-02-14
**Estado:** Pendiente de implementación
**Prioridad:** Alta — el procesador de retenciones no puede funcionar correctamente sin estos cambios

---

## Contexto

El archivo `src/modules/payment/services/processors/whithholding.processor.ts` construye un `SupplierTaxProfile` interno que alimenta al servicio de cálculo con IA. Para eso consulta campos del proveedor que **actualmente no existen** en el schema de Supplier (`src/shared/schemas/supplier/supplier.schema.ts`).

El flujo es:
1. Se encola un job via BullMQ con el `supplierId` y datos del pago
2. El processor busca al proveedor y construye su perfil fiscal
3. Ese perfil se pasa al `WithholdingConceptLookupService` para filtrar conceptos aplicables
4. Los conceptos candidatos + perfil van a un prompt que resuelve un LLM (OpenAI / OpenRouter)
5. El LLM retorna las retenciones a aplicar con un nivel de confianza
6. Si la confianza >= 0.8 se guarda en el pago como `withholdingCalculation`

Sin los campos faltantes, el processor trabaja con datos incompletos, aplica retenciones incorrectas o falla en los shortcuts de exención.

---

## Archivos involucrados

| Archivo | Rol |
|---|---|
| `src/modules/payment/services/processors/whithholding.processor.ts` | Orquestador principal del cálculo |
| `src/modules/payment/services/withholding/withholding-concept-lookup.service.ts` | Filtra conceptos de retención por perfil fiscal |
| `src/modules/payment/services/withholding/withholding-prompt-builder.ts` | Construye el prompt para el LLM |
| `src/modules/payment/services/withholding/ai-calculation.service.ts` | Ejecuta el LLM y valida el resultado |
| `src/modules/payment/dto/withholding-calculation.dto.ts` | Define `SupplierTaxProfile` y demás DTOs |
| `src/shared/schemas/supplier/supplier.schema.ts` | **Schema a modificar** |
| `src/shared/enum/supplier.enum.ts` | **Enums a modificar/ampliar** |
| `src/modules/withholding/enums/withholding.enum.ts` | Contiene `DeclarantStatus` ya definido |

---

## Campos faltantes en Supplier

### Críticos — bloquean el funcionamiento correcto

#### 1. `isRetentionExempt: boolean`
- **Usado en:** línea 44 del processor (shortcut de salida temprana)
- **Efecto sin el campo:** se aplican retenciones a proveedores exentos
- **Lógica:**
  ```typescript
  // En whithholding.processor.ts línea 44
  if (supplier.isRetentionExempt || supplier.isSelfRetainer) {
    // retorna sin calcular retenciones
  }

  // En el método isExempt() línea ~213
  if (supplier.isRetentionExempt) return true;
  ```
- **Schema sugerido:**
  ```typescript
  @Prop({ default: false })
  isRetentionExempt: boolean;
  ```

---

#### 2. `isSelfRetainer: boolean`
- **Usado en:** línea 44 del processor (shortcut de salida temprana)
- **Efecto sin el campo:** se intentan calcular retenciones a autoretenedores, cuando el pagador no debe practicarles retención
- **Lógica:**
  ```typescript
  if (supplier.isRetentionExempt || supplier.isSelfRetainer) {
    return; // No se practica retención
  }
  ```
- **Schema sugerido:**
  ```typescript
  @Prop({ default: false })
  isSelfRetainer: boolean;
  ```

---

#### 3. `declarantStatus: DeclarantStatus`
- **Usado en:** `SupplierTaxProfile` — el lookup filtra los `WithholdingApplicableRate` por este valor
- **Efecto sin el campo:** se usa `'unknown'` por defecto, lo que puede llevar a aplicar tasas incorrectas
- **Enum ya existe en:** `src/modules/withholding/enums/withholding.enum.ts`
  ```typescript
  export enum DeclarantStatus {
    DECLARANT = 'declarant',
    NON_DECLARANT = 'non_declarant',
    NOT_APPLICABLE = 'not_applicable',
  }
  ```
- **Schema sugerido:**
  ```typescript
  @Prop({ enum: DeclarantStatus, default: DeclarantStatus.NON_DECLARANT })
  declarantStatus: DeclarantStatus;
  ```

---

#### 4. `ciiuCode: string`
- **Usado en:** `WithholdingConceptLookupService` — filtra conceptos cuyo `suggestedCiiuCodes` contiene el código del proveedor; y filtra ICA concepts por `ciiuCodes`
- **Efecto sin el campo:** el filtrado de conceptos aplicables es genérico y menos preciso, pudiendo sugerir conceptos irrelevantes al LLM
- **Schema sugerido:**
  ```typescript
  @Prop({ trim: true })
  ciiuCode?: string;
  ```
- **Nota:** Es el código CIIU Rev. 4 de la actividad económica principal del proveedor (ej. `"6201"` para desarrollo de software)

---

#### 5. `taxRegime: TaxRegime` (enum nuevo)
- **Usado en:** método `isExempt()` del processor
  ```typescript
  // Si está en Régimen Simple, no se le practica retención de renta
  if (supplier.taxRegime === 'simple') return true;
  ```
- **Efecto sin el campo:** proveedores en Régimen Simple de Tributación reciben retenciones incorrectamente
- **Enum a crear en** `src/shared/enum/supplier.enum.ts`:
  ```typescript
  export enum TaxRegime {
    ORDINARY = 'ordinary',        // Régimen Ordinario
    SIMPLE = 'simple',            // Régimen Simple de Tributación (RST)
    SPECIAL = 'special',          // Régimen Especial (fundaciones, cooperativas)
    NOT_APPLICABLE = 'not_applicable', // Para personas naturales sin actividad económica
  }
  ```
- **Schema sugerido:**
  ```typescript
  @Prop({ enum: TaxRegime, default: TaxRegime.ORDINARY })
  taxRegime: TaxRegime;
  ```

---

### Importantes — afectan precisión del cálculo

#### 6. `department: string`
- **Usado en:** construcción del `SupplierTaxProfile` para ICA (impuesto municipal)
- **Efecto sin el campo:** los conceptos ICA no se pueden filtrar correctamente por municipio + departamento
- **Schema sugerido:**
  ```typescript
  @Prop({ trim: true })
  department?: string;
  ```

---

#### 7. `municipality: string` (estandarización del campo `city`)
- **Situación actual:** el schema tiene `city?: string`, pero el processor busca `supplier.municipality` y hace fallback a `(supplier as any).city`
- **Efecto:** el código usa casting `any` para acceder al campo, lo cual es frágil
- **Decisión a tomar:** una de dos opciones:
  - **Opción A (recomendada):** Renombrar `city` → `municipality` en el schema y actualizar todos los usos
  - **Opción B:** Mantener `city` para uso general y agregar `municipality` como campo fiscal explícito (puede haber duplicidad)

---

#### 8. `personType: PersonType` (enum nuevo)
- **Situación actual:** el processor tiene un método `inferPersonType()` que deduce el tipo desde `typeIdentification`:
  ```typescript
  // NIT → juridica, CC/CE/PASSPORT → natural
  ```
- **Efecto:** la inferencia es frágil — un extranjero con NIT sería clasificado como jurídica incorrectamente
- **Enum a crear en** `src/shared/enum/supplier.enum.ts`:
  ```typescript
  export enum PersonType {
    NATURAL = 'natural',
    JURIDICA = 'juridica',
  }
  ```
- **Schema sugerido:**
  ```typescript
  @Prop({ enum: PersonType })
  personType?: PersonType;
  ```

---

### Opcional — preparación para reglas futuras

#### 9. `isLargeContributor: boolean`
- **Usado en:** se incluye en `SupplierTaxProfile` pero la lógica actual no lo consume directamente
- **Relevancia futura:** Grandes Contribuyentes tienen tratamientos especiales en retenciones y reportes exógenos DIAN
- **Schema sugerido:**
  ```typescript
  @Prop({ default: false })
  isLargeContributor: boolean;
  ```

---

## Plan de implementación

### Paso 1 — Crear / actualizar enums en `supplier.enum.ts`

Agregar los siguientes enums al archivo `src/shared/enum/supplier.enum.ts`:

```typescript
export enum TaxRegime {
  ORDINARY = 'ordinary',
  SIMPLE = 'simple',
  SPECIAL = 'special',
  NOT_APPLICABLE = 'not_applicable',
}

export enum PersonType {
  NATURAL = 'natural',
  JURIDICA = 'juridica',
}
```

---

### Paso 2 — Agregar campos al schema de Supplier

En `src/shared/schemas/supplier/supplier.schema.ts`, agregar los nuevos campos en una sección agrupada (por ejemplo, junto a los campos existentes de clasificación fiscal):

```typescript
// --- Perfil fiscal (requerido por retenciones) ---

@Prop({ default: false })
isRetentionExempt: boolean;

@Prop({ default: false })
isSelfRetainer: boolean;

@Prop({ default: false })
isLargeContributor: boolean;

@Prop({ enum: DeclarantStatus, default: DeclarantStatus.NON_DECLARANT })
declarantStatus: DeclarantStatus;

@Prop({ enum: TaxRegime, default: TaxRegime.ORDINARY })
taxRegime: TaxRegime;

@Prop({ enum: PersonType })
personType?: PersonType;

@Prop({ trim: true })
ciiuCode?: string;

@Prop({ trim: true })
department?: string;

// municipality: resolver si se renombra 'city' o se agrega campo nuevo
```

---

### Paso 3 — Actualizar la interfaz / tipo de Supplier

Si existe un tipo TypeScript separado del schema (interfaz o clase DTO), actualizar también con los nuevos campos.

Revisar:
- `src/shared/schemas/supplier/supplier.schema.ts` — clase principal con decoradores Mongoose
- Cualquier DTO de creación/edición de proveedor que se exponga en la API

---

### Paso 4 — Actualizar DTOs de Supplier (Create / Update)

Agregar los nuevos campos como opcionales en los DTOs de creación y actualización para que puedan ser enviados desde el frontend o vía API:

```typescript
// En CreateSupplierDto / UpdateSupplierDto
@IsOptional()
@IsBoolean()
isRetentionExempt?: boolean;

@IsOptional()
@IsBoolean()
isSelfRetainer?: boolean;

@IsOptional()
@IsBoolean()
isLargeContributor?: boolean;

@IsOptional()
@IsEnum(DeclarantStatus)
declarantStatus?: DeclarantStatus;

@IsOptional()
@IsEnum(TaxRegime)
taxRegime?: TaxRegime;

@IsOptional()
@IsEnum(PersonType)
personType?: PersonType;

@IsOptional()
@IsString()
ciiuCode?: string;

@IsOptional()
@IsString()
department?: string;
```

---

### Paso 5 — Actualizar WithholdingProcessor para usar campos directos

Una vez que los campos existen en el schema, eliminar los castings `any` y la lógica de inferencia frágil en el processor:

- Eliminar o simplificar `inferPersonType()` — usar `supplier.personType` directamente
- Eliminar el fallback `(supplier as any).city` — usar `supplier.municipality` directamente
- El `SupplierTaxProfile` se construirá con datos reales en lugar de inferidos

---

### Paso 6 — Migración de datos existentes (si aplica)

Si hay proveedores ya registrados en la base de datos, considerar:
- Los campos `boolean` tienen `default: false` → no requieren migración
- `declarantStatus` tiene default `NON_DECLARANT` → conservador (mayor retención)
- `taxRegime` tiene default `ORDINARY` → correcto para la mayoría
- `ciiuCode`, `department`, `personType`, `municipality` → quedarán `undefined` para registros existentes; el processor ya maneja estos casos con lógica de fallback

No se requiere una migración destructiva, pero sería conveniente completar el perfil fiscal de los proveedores activos antes de activar el procesador en producción.

---

## Resumen de cambios por archivo

| Archivo | Cambio |
|---|---|
| `src/shared/enum/supplier.enum.ts` | Agregar `TaxRegime` y `PersonType` |
| `src/shared/schemas/supplier/supplier.schema.ts` | Agregar 9 campos nuevos |
| DTOs de Supplier (Create/Update) | Agregar campos opcionales con validaciones |
| `src/modules/payment/services/processors/whithholding.processor.ts` | Remover castings `any` y simplificar `inferPersonType()` |
