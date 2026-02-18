import { ApiProperty } from '@nestjs/swagger';

export class SupplierByNitResponseDto {
  @ApiProperty({
    type: String,
    example: '03',
    description: 'Código de la cámara de comercio',
  })
  codigo_camara: string;

  @ApiProperty({
    type: String,
    example: 'BARRANQUILLA',
    description: 'Nombre de la cámara de comercio',
  })
  camara_comercio: string;

  @ApiProperty({
    type: String,
    example: '738994',
    description: 'Número de matrícula mercantil',
  })
  matricula: string;

  @ApiProperty({
    type: String,
    example: '000000000000',
    description: 'Número de inscripción como proponente',
  })
  inscripcion_proponente: string;

  @ApiProperty({
    type: String,
    example: 'INVERSIONES ACEMAR S.A.S',
    description: 'Razón social de la empresa',
  })
  razon_social: string;

  @ApiProperty({
    type: String,
    example: '02',
    description: 'Código de la clase de identificación',
  })
  codigo_clase_identificacion: string;

  @ApiProperty({
    type: String,
    example: 'NIT',
    description: 'Clase de identificación',
  })
  clase_identificacion: string;

  @ApiProperty({
    type: String,
    example: '901302548',
    description: 'Número de identificación',
  })
  numero_identificacion: string;

  @ApiProperty({
    type: String,
    example: '901302548',
    description: 'NIT de la empresa',
  })
  nit: string;

  @ApiProperty({
    type: String,
    example: '9',
    description: 'Dígito de verificación del NIT',
  })
  digito_verificacion: string;

  @ApiProperty({
    type: String,
    example: '4772',
    description: 'Código CIIU de la actividad económica principal',
  })
  cod_ciiu_act_econ_pri: string;

  @ApiProperty({
    type: String,
    example: '4771',
    description: 'Código CIIU de la actividad económica secundaria',
  })
  cod_ciiu_act_econ_sec: string;

  @ApiProperty({
    type: String,
    example: '20190710',
    description: 'Fecha de matrícula (YYYYMMDD)',
  })
  fecha_matricula: string;

  @ApiProperty({
    type: String,
    example: '20250405',
    description: 'Fecha de renovación (YYYYMMDD)',
  })
  fecha_renovacion: string;

  @ApiProperty({
    type: String,
    example: '2025',
    description: 'Último año renovado',
  })
  ultimo_ano_renovado: string;

  @ApiProperty({
    type: String,
    example: '99991231',
    description: 'Fecha de vigencia (YYYYMMDD)',
  })
  fecha_vigencia: string;

  @ApiProperty({
    type: String,
    example: '02',
    description: 'Código del tipo de sociedad',
  })
  codigo_tipo_sociedad: string;

  @ApiProperty({
    type: String,
    example: 'SOCIEDAD COMERCIAL',
    description: 'Tipo de sociedad',
  })
  tipo_sociedad: string;

  @ApiProperty({
    type: String,
    example: '16',
    description: 'Código de la organización jurídica',
  })
  codigo_organizacion_juridica: string;

  @ApiProperty({
    type: String,
    example: 'SOCIEDADES POR ACCIONES SIMPLIFICADAS SAS',
    description: 'Organización jurídica',
  })
  organizacion_juridica: string;

  @ApiProperty({
    type: String,
    example: '01',
    description: 'Código de la categoría de matrícula',
  })
  codigo_categoria_matricula: string;

  @ApiProperty({
    type: String,
    example: 'SOCIEDAD ó PERSONA JURIDICA PRINCIPAL ó ESAL',
    description: 'Categoría de matrícula',
  })
  categoria_matricula: string;

  @ApiProperty({
    type: String,
    example: '01',
    description: 'Código del estado de la matrícula',
  })
  codigo_estado_matricula: string;

  @ApiProperty({
    type: String,
    example: 'ACTIVA',
    description: 'Estado de la matrícula',
  })
  estado_matricula: string;

  @ApiProperty({
    type: String,
    example: 'CEDULA DE CIUDADANIA',
    description: 'Clase de identificación del representante legal',
  })
  clase_identificacion_rl: string;

  @ApiProperty({
    type: String,
    example: '1140837081',
    description: 'Número de identificación del representante legal',
  })
  num_identificacion_representante_legal: string;

  @ApiProperty({
    type: String,
    example: 'Acevedo Rojas Jaime Felipe',
    description: 'Nombre del representante legal',
  })
  representante_legal: string;

  @ApiProperty({
    type: String,
    example: '2025/06/13 10:47:02.670000000',
    description: 'Fecha de actualización de la información',
  })
  fecha_actualizacion: string;
}
