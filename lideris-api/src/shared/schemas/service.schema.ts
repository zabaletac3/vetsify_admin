import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { ServiceLevelOfComplexity } from '@shared/enum/service.enum';
import { required } from 'joi';

import { ServiceCategory } from './service-category.schema';
import { Company } from './company.schema';
import { Department } from './deparment.schema';
export type ServiceDocument = HydratedDocument<Service>;

@Schema({ _id: false })
export class Material {
  @ApiProperty({
    type: String,
    required: true,
    example: 'Gauze pads',
    description: 'Name of the material included or excluded in the service',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'Sterile gauze pads used for wound care',
    description: 'Detailed description of the material',
  })
  @Prop({ type: String, required: true })
  description: string;

  @ApiProperty({
    type: Number,
    required: false,
    example: 10,
    description: 'Quantity of the material used or required',
  })
  @Prop({ type: Number, required: false })
  quantity: number;
}

@Schema({
  timestamps: true,
  collection: 'services',
})
export class Service {
  @ApiProperty({
    type: String,
    required: false,
    example: 'SERV-TECNO-1',
    description: 'Unique code that identifies the service',
  })
  @Prop({ type: String, required: false, unique: true })
  code: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'Ultrasound Exam',
    description: 'Name of the service provided',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    description: 'The type of the item (product or service)',
    type: String,
    required: true,
    enum: ['product', 'service'],
    example: 'service',
  })
  @Prop({ type: String, required: true, enum: ['product', 'service'], default: 'service' })
  type: 'product' | 'service';

  @ApiProperty({
    type: String,
    required: false,
    example: 'Non-invasive imaging service',
    description: 'Detailed description of the service and its scope',
  })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({
    type: SchemaTypes.ObjectId,
    required: false,
    example: new Types.ObjectId(),
    description:
      'ID of the service category it belongs to (medical services, technical services, maintenance services, etc.)',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: ServiceCategory.name, required: false })
  categoryServiceId: Types.ObjectId;

  @ApiProperty({
    type: [SchemaTypes.ObjectId],
    required: false,
    example: [new Types.ObjectId()],
    description: 'The category supplier ids',
  })
  @Prop({ type: [{ type: [SchemaTypes.ObjectId], ref: 'SupplierCategory' }], default: [] })
  categorySupplierIds?: Types.ObjectId[];

  @ApiProperty({
    type: String,
    required: false,
    example: 'technical',
    description: 'Get enums-parameters/enum-name-company/companyId, enumName:"ServiceType"',
  })
  @Prop({ type: String, required: false })
  serviceType: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'diagnostic',
    description: 'Get enums-parameters/enum-name-company/companyId, enumName:"ProcedureType"',
  })
  @Prop({ type: String, required: false })
  procedureType: string;

  @ApiProperty({
    type: String,
    required: false,
    example: ServiceLevelOfComplexity.LOW,
    description: 'Level of complexity assigned to the service (e.g., low, medium, high)',
  })
  @Prop({ type: String, required: false, enum: ServiceLevelOfComplexity })
  levelOfComplexity: ServiceLevelOfComplexity;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indicates if the service is billable (true = can be billed)',
  })
  @Prop({ type: Boolean, required: false, default: true })
  isBillable: boolean;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
    description: 'Specifies whether the service is exempt from VAT (IVA)',
  })
  @Prop({ type: Boolean, required: false, default: false })
  ivaExempt: boolean;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: false,
    description: 'Indicates whether the service is performed externally (outside the facility)',
  })
  @Prop({ type: Boolean, required: false, default: false })
  isExternal: boolean;

  @ApiProperty({
    type: String,
    required: false,
    example: '8 Hours',
    description: 'Estimated time to complete the service',
  })
  @Prop({ type: String, required: false })
  estimatedTime: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Fasting required before examination',
    description: 'List of special requirements or preconditions for the service',
  })
  @Prop({ type: String, required: false })
  requirements: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['Verify ID', 'Check vital signs'],
    description: 'Checklist steps that should be followed during service delivery',
  })
  @Prop({ type: [String], required: false })
  checklists: string[];

  @ApiProperty({
    type: [Material],
    required: false,
    example: [{ name: 'Gloves', description: 'Latex gloves', quantity: 2 }],
    description: 'List of materials included in the service',
  })
  @Prop({ type: [Material], required: false })
  includedMaterials: Material[];

  @ApiProperty({
    type: [Material],
    required: false,
    example: [{ name: 'Syringe', description: 'Disposable syringe', quantity: 1 }],
    description: 'List of materials not included but possibly required by the service',
  })
  @Prop({ type: [Material], required: false })
  excludedMaterials: Material[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['ambulatory', 'inpatient'],
    description: 'Get enums-parameters/enum-name-company/companyId, enumName:"ExecutionLocation"',
  })
  @Prop({ type: [String], required: false })
  executionLocation: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indica si el procedimiento requiere agendamiento',
  })
  @Prop({ type: Boolean, required: false, default: true })
  requiresScheduling: boolean;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['doctor', 'nurse'],
    description: 'Get enums-parameters/enum-name-company/companyId, enumName:"ProfessionalType"',
  })
  @Prop({ type: [String], required: false })
  responsibleProfessionalType: string[];

  @ApiProperty({
    description: 'Company registering the service',
    type: SchemaTypes.ObjectId,
    required: true,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    description: 'Department registering the service',
    type: SchemaTypes.ObjectId,
    required: false,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId: Types.ObjectId;

  @ApiProperty({
    description: 'The last purchase date of the product',
    type: Date,
    required: false,
    example: '2021-01-01',
  })
  @Prop({ type: Date, required: false, default: null })
  lastPurchaseDate: Date;

  @ApiProperty({
    description: 'The last purchase price of the product',
    type: Number,
    required: false,
    example: 10000,
  })
  @Prop({ type: Number, required: false, default: 0 })
  lastPurchasePrice: number;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indicates if the service is currently active and available for use',
  })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({
    type: Date,
    required: false,
    example: new Date(),
    description: 'Timestamp of when the service was soft-deleted (if applicable)',
  })
  @Prop({ type: Date, required: false, default: null })
  deletedAt: Date;

  @ApiProperty({
    description: 'The images of the product',
    required: false,
    type: [String],
    example: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  })
  @Prop({ type: [String], default: [], required: false })
  images: string[];

  @ApiProperty({
    description: 'The urls of the product',
    required: false,
    type: [String],
    example: ['https://example.com/url1', 'https://example.com/url2'],
  })
  @Prop({ type: [String], default: [], required: false })
  urls: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indicates if the service is in revision',
  })
  @Prop({ type: Boolean, required: false, default: false })
  inRevision: boolean;

  //Private fields
  _id: Types.ObjectId;
}

export const ServiceSchema = SchemaFactory.createForClass(Service);

ServiceSchema.index({ name: 1 });
ServiceSchema.index({ categoryServiceId: 1 });
ServiceSchema.index({ serviceType: 1 });
ServiceSchema.index({ levelOfComplexity: 1 });
ServiceSchema.index({ isActive: 1 });
ServiceSchema.index({ isExternal: 1 });
ServiceSchema.index({ isBillable: 1 });
ServiceSchema.index({ deletedAt: 1 });
