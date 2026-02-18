import { ApiProperty } from '@nestjs/swagger';

export class SourceDto {
  @ApiProperty({
    type: String,
    example: 'rut_document.pdf',
    description: 'Nombre del archivo fuente analizado',
  })
  filename: string | null;

  @ApiProperty({ type: [Number], example: [1, 2], description: 'Páginas analizadas del documento' })
  pages_analyzed: number[];

  @ApiProperty({ type: String, example: 'RUT', description: 'Tipo de documento detectado' })
  document_type: 'RUT' | 'DESCONOCIDO';

  @ApiProperty({ type: String, example: 'DIAN', description: 'Entidad emisora del documento' })
  issuer: string;

  @ApiProperty({
    type: String,
    example: '2024-06-13T10:47:02.670Z',
    description: 'Fecha y hora de extracción',
  })
  extraction_timestamp: string;
}

export class IdentificacionDto {
  @ApiProperty({ type: String, example: '900123456', description: 'Número de NIT' })
  nit: string | null;

  @ApiProperty({ type: String, example: '5', description: 'Dígito de verificación' })
  dv: string | null;

  @ApiProperty({ type: String, example: 'JURIDICA', description: 'Tipo de persona' })
  tipo_persona: 'NATURAL' | 'JURIDICA' | 'OTRO' | null;

  @ApiProperty({ type: String, example: 'NIT', description: 'Tipo de documento' })
  tipo_documento: 'CC' | 'CE' | 'NIT' | 'TI' | 'PAS' | 'OTRO' | null;

  @ApiProperty({ type: String, example: '900123456', description: 'Número de documento' })
  numero_documento: string | null;

  @ApiProperty({ type: String, example: 'Juan', description: 'Primer nombre' })
  nombre_1: string | null;

  @ApiProperty({ type: String, example: 'Carlos', description: 'Segundo nombre' })
  nombre_2: string | null;

  @ApiProperty({ type: String, example: 'Pérez', description: 'Primer apellido' })
  apellido_1: string | null;

  @ApiProperty({ type: String, example: 'Gómez', description: 'Segundo apellido' })
  apellido_2: string | null;

  @ApiProperty({ type: String, example: 'INVERSIONES ACEMAR S.A.S', description: 'Razón social' })
  razon_social: string | null;
}

export class UbicacionDto {
  @ApiProperty({ type: String, example: 'Cra 10 # 20-30', description: 'Dirección principal' })
  direccion_principal: string | null;

  @ApiProperty({
    type: String,
    example: 'Cra 10 # 20-30 Oficina 101',
    description: 'Dirección de notificaciones',
  })
  direccion_notificaciones: string | null;

  @ApiProperty({ type: String, example: 'Bogotá', description: 'Municipio' })
  municipio: string | null;

  @ApiProperty({ type: String, example: 'Cundinamarca', description: 'Departamento' })
  departamento: string | null;

  @ApiProperty({ type: String, example: 'Colombia', description: 'País' })
  pais: string | null;

  @ApiProperty({ type: String, example: '110111', description: 'Código postal' })
  codigo_postal: string | null;
}

export class ContactoDto {
  @ApiProperty({ type: String, example: '6011234567', description: 'Teléfono fijo' })
  telefono_fijo: string | null;

  @ApiProperty({ type: String, example: '3001234567', description: 'Teléfono móvil' })
  telefono_movil: string | null;

  @ApiProperty({ type: String, example: 'correo@empresa.com', description: 'Correo electrónico' })
  correo_electronico: string | null;
}

export class ActividadEconomicaDto {
  @ApiProperty({ type: String, example: '6201', description: 'Código CIIU principal' })
  ciiu_principal: string | null;

  @ApiProperty({
    type: [String],
    example: ['6202', '6311'],
    description: 'Códigos CIIU secundarios',
  })
  ciiu_secundarias: string[];

  @ApiProperty({
    type: String,
    example: 'Actividades de desarrollo de sistemas informáticos',
    description: 'Descripción principal de la actividad económica',
  })
  descripcion_principal: string | null;
}

export class ResponsabilidadFiscalDto {
  @ApiProperty({ type: String, example: '48', description: 'Código de la responsabilidad fiscal' })
  codigo: string;

  @ApiProperty({
    type: String,
    example: 'IVA Régimen Común',
    description: 'Descripción de la responsabilidad fiscal',
  })
  descripcion: string | null;

  @ApiProperty({
    type: String,
    example: '2020-01-01',
    description: 'Fecha desde la que está vigente',
  })
  vigente_desde: string | null;
}

export class FechasDto {
  @ApiProperty({ type: String, example: '2010-05-20', description: 'Fecha de inscripción' })
  inscripcion: string | null;

  @ApiProperty({
    type: String,
    example: '2024-06-13',
    description: 'Fecha de última actualización',
  })
  ultima_actualizacion: string | null;

  @ApiProperty({
    type: String,
    example: '2010-06-01',
    description: 'Fecha de inicio de actividades',
  })
  inicio_actividades: string | null;

  @ApiProperty({
    type: String,
    example: '2010-05-20',
    description: 'Fecha de expedición del documento',
  })
  expedicion_documento: string | null;
}

export class SucursalDto {
  @ApiProperty({ type: String, example: 'Sucursal Norte', description: 'Nombre de la sucursal' })
  nombre: string | null;

  @ApiProperty({ type: String, example: '6201', description: 'Código CIIU de la sucursal' })
  ciiu: string | null;

  @ApiProperty({ type: String, example: 'Cra 15 # 45-67', description: 'Dirección de la sucursal' })
  direccion: string | null;

  @ApiProperty({ type: String, example: 'Medellín', description: 'Municipio de la sucursal' })
  municipio: string | null;

  @ApiProperty({ type: String, example: 'Antioquia', description: 'Departamento de la sucursal' })
  departamento: string | null;

  @ApiProperty({ type: String, example: '001', description: 'Código de la sucursal' })
  codigo: string | null;
}

export class ValidacionesDto {
  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'Indica si el formato del NIT es válido',
  })
  nit_formato_valido: boolean;

  @ApiProperty({
    type: [Boolean, String],
    example: true,
    description: 'Indica si el DV coincide con el NIT',
  })
  dv_coincide_con_nit: boolean | string;

  @ApiProperty({
    type: [Boolean, String],
    example: true,
    description: 'Indica si los CIIU son válidos',
  })
  ciiu_validos: boolean | string;

  @ApiProperty({
    type: [Boolean, String],
    example: true,
    description: 'Indica si los correos electrónicos son válidos',
  })
  emails_validos: boolean | string;

  @ApiProperty({
    type: [Boolean, String],
    example: true,
    description: 'Indica si los teléfonos están normalizados',
  })
  telefonos_normalizados: boolean | string;
}

export class RawExcerptDto {
  @ApiProperty({ type: String, example: 'razon_social', description: 'Campo extraído' })
  campo: string;

  @ApiProperty({ type: String, example: 'INVERSIONES ACEMAR S.A.S', description: 'Texto extraído' })
  texto: string;

  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Página del documento de donde se extrajo el texto',
  })
  page: number;
}

export class SupplierByRutResponseDto {
  @ApiProperty({ type: String, example: '1.0', description: 'Versión del formato de extracción' })
  version: string;

  @ApiProperty({ type: SourceDto, description: 'Información de la fuente del documento' })
  source: SourceDto;

  @ApiProperty({ type: IdentificacionDto, description: 'Datos de identificación' })
  identificacion: IdentificacionDto;

  @ApiProperty({ type: UbicacionDto, description: 'Datos de ubicación' })
  ubicacion: UbicacionDto;

  @ApiProperty({ type: ContactoDto, description: 'Datos de contacto' })
  contacto: ContactoDto;

  @ApiProperty({ type: ActividadEconomicaDto, description: 'Información de actividad económica' })
  actividad_economica: ActividadEconomicaDto;

  @ApiProperty({ type: [ResponsabilidadFiscalDto], description: 'Responsabilidades fiscales' })
  responsabilidades_fiscales: ResponsabilidadFiscalDto[];

  @ApiProperty({
    type: String,
    example: 'SIMPLE',
    description: 'Régimen tributario',
    enum: [
      'SIMPLE',
      'ORDINARIO',
      'GRAN CONTRIBUYENTE',
      'AUTORRETENEDOR',
      'NO RESPONSABLE IVA',
      'OTRO',
      null,
    ],
    nullable: true,
  })
  regimen:
    | 'SIMPLE'
    | 'ORDINARIO'
    | 'GRAN CONTRIBUYENTE'
    | 'AUTORRETENEDOR'
    | 'NO RESPONSABLE IVA'
    | 'OTRO'
    | null;

  @ApiProperty({ type: FechasDto, description: 'Fechas relevantes del RUT' })
  fechas: FechasDto;

  @ApiProperty({
    type: String,
    example: 'ACTIVO',
    description: 'Estado del RUT',
    enum: ['ACTIVO', 'SUSPENDIDO', 'CANCELADO', 'OTRO', null],
    nullable: true,
  })
  estado: 'ACTIVO' | 'SUSPENDIDO' | 'CANCELADO' | 'OTRO' | null;

  @ApiProperty({ type: [SucursalDto], description: 'Sucursales registradas' })
  sucursales: SucursalDto[];

  @ApiProperty({ type: ValidacionesDto, description: 'Resultados de validaciones automáticas' })
  validaciones: ValidacionesDto;

  @ApiProperty({
    type: [RawExcerptDto],
    description: 'Fragmentos de texto extraídos del documento',
  })
  raw_excerpts: RawExcerptDto[];

  @ApiProperty({
    type: [String],
    example: ['dv', 'direccion_principal'],
    description: 'Campos faltantes en la extracción',
  })
  missing_fields: string[];

  @ApiProperty({
    type: [String],
    example: ['El NIT no tiene el formato esperado'],
    description: 'Advertencias encontradas durante la extracción',
  })
  advertencias: string[];

  @ApiProperty({
    type: Number,
    example: 0.98,
    description: 'Nivel de confianza de la extracción (0 a 1)',
  })
  confidence: number;
}
