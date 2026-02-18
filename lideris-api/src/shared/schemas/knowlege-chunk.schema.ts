import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument } from 'mongoose';

export type KnowlegeChunkDocument = HydratedDocument<KnowlegeChunk>;

@Schema({
  timestamps: true,
  collection: 'knowlege_chunks',
})
export class KnowlegeChunk {
  @ApiProperty({ description: 'ID del documento fuente', type: String, required: false })
  @Prop({ type: String, index: true })
  docId?: string;

  @ApiProperty({ description: 'Fuente del conocimiento', type: String, required: false })
  @Prop({ type: String })
  source?: string;

  @ApiProperty({ description: 'Número de página', type: Number, required: false })
  @Prop({ type: Number })
  page?: number;

  @ApiProperty({
    description: 'Índice del fragmento dentro del documento',
    type: Number,
    required: false,
  })
  @Prop({ type: Number })
  chunkIndex?: number;

  @ApiProperty({ description: 'Texto del fragmento', type: String, required: true })
  @Prop({ type: String, required: true })
  text: string;

  @ApiProperty({
    description: 'Vector de embedding',
    type: [Number],
    required: true,
    isArray: true,
  })
  @Prop({ type: [Number], required: true })
  embedding: number[];

  @ApiProperty({ description: 'ID de la empresa', type: String, required: false })
  @Prop({ type: String, index: false })
  companyId?: string;

  @ApiProperty({
    description: 'Módulos relacionados',
    type: [String],
    required: false,
    isArray: true,
  })
  @Prop({ type: [String], index: true })
  modules?: string[];

  @ApiProperty({
    description: 'Etiquetas asociadas',
    type: [String],
    required: false,
    isArray: true,
  })
  @Prop({ type: [String], index: true })
  tags?: string[];

  @ApiProperty({ description: 'Hash único para idempotencia', type: String, required: false })
  @Prop({ type: String, index: true })
  hash?: string;
}

export const KnowlegeChunkSchema = SchemaFactory.createForClass(KnowlegeChunk);

// 1. Índice para companyId
KnowlegeChunkSchema.index({ companyId: 1 });

// 2. Índice para búsqueda de texto
KnowlegeChunkSchema.index({ text: 'text' });

// 3. Índices compuestos para filtros comunes
KnowlegeChunkSchema.index({ companyId: 1, modules: 1 });
KnowlegeChunkSchema.index({ companyId: 1, tags: 1 });
