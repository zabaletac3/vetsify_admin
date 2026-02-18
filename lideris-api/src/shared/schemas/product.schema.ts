import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { InvimaStatus, MedicationType, Sex, SpecialControlType } from '@shared/enum/product.enum';

import { ProductCategory } from './product-category.schema';
import { Company } from './company.schema';
import { Supplier } from './supplier/supplier.schema';
import { Department } from './deparment.schema';
import { InventoryDocument } from './inventory.schema';

export type ProductDocument = HydratedDocument<Product>;

export type ProductWithInventory = ProductDocument & {
  inventory?: InventoryDocument;
};

@Schema({ collection: 'products', timestamps: true })
export class Product {
  @ApiProperty({
    description: 'The name of the product',
    type: String,
    required: true,
    example: 'Mackbook Pro',
  })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({
    description: 'The type of the item (product or service)',
    type: String,
    required: true,
    enum: ['product', 'service'],
    example: 'product',
  })
  @Prop({ type: String, required: true, enum: ['product', 'service'], default: 'product' })
  type: 'product' | 'service';

  @ApiProperty({
    description: 'The brand of the product',
    type: String,
    required: false,
    example: 'Apple',
  })
  @Prop({ type: String, required: false })
  brand: string;

  @ApiProperty({
    description: 'The description of the product',
    type: String,
    required: false,
    example: 'Mackbook Pro with 16GB of RAM and 512GB of SSD',
  })
  @Prop({ type: String, required: false })
  description: string;

  @ApiProperty({
    description: 'The company id of the category',
    type: String,
    required: true,
    example: '67ffce197299624d3983fe62',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    description: 'Department registering the product',
    type: SchemaTypes.ObjectId,
    required: false,
    example: new Types.ObjectId(),
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId: Types.ObjectId;

  @ApiProperty({
    description: 'The category of the product',
    type: String,
    required: false,
    example: '67ffce197299624d3983fe62',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: ProductCategory.name, required: false })
  categoryId: Types.ObjectId;

  @ApiProperty({
    description: 'The category supplier id of the product',
    type: [String],
    required: false,
    example: ['67ffce197299624d3983fe62'],
  })
  @Prop({
    type: [{ type: [SchemaTypes.ObjectId], ref: 'SupplierCategory' }],
    required: false,
    default: [],
  })
  categorySupplierIds?: Types.ObjectId[];

  @ApiProperty({
    description: 'The supplier id of the product',
    type: String,
    required: false,
    example: '67ffce197299624d3983fe62',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Supplier.name, required: false })
  supplierId?: Types.ObjectId;

  @ApiProperty({
    description: 'Indicates if the product requires a batch number',
    type: Boolean,
    required: false,
    example: true,
  })
  @Prop({ type: Boolean, required: false, default: true })
  requiresBatch?: boolean;

  @ApiProperty({
    description: 'The weight of the product',
    type: Number,
    required: false,
    example: 1000,
  })
  @Prop({ type: Number, required: false })
  weight: number;

  @ApiProperty({
    description: 'The dimensions of the product',
    type: String,
    required: false,
    example: '10x10x10',
  })
  @Prop({ type: String, required: false })
  dimensions: string;

  @ApiProperty({
    description: 'The measurement magnitude of the product',
    type: String,
    required: false,
    example: 'LGL',
  })
  @Prop({ type: String, required: false })
  measurementMagnitude: string;

  @ApiProperty({
    description: 'The unit of measure of the product',
    type: String,
    required: false,
    example: 'kg',
  })
  @Prop({ type: String, required: false })
  unitMeasure: string;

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
    description: 'The laboratory of the product',
    type: String,
    required: false,
    example: 'Laboratory 1',
  })
  @Prop({ type: String, required: false })
  laboratory: string;

  @ApiProperty({
    description: 'The invima code of the product',
    type: String,
    required: false,
    example: '2015M-001234-R1',
  })
  @Prop({ type: String, required: false })
  invimaCode: string;

  @ApiProperty({
    description: 'The batch number of the product',
    type: String,
    required: false,
    example: '2015M-001234-R1',
  })
  @Prop({ type: String, required: false })
  batchNumber: string;

  @ApiProperty({
    description: 'Expiration date for the batch',
    type: Date,
    required: false,
    example: '2024-12-31',
  })
  @Prop({ type: Date, required: false })
  batchExpirationDate: Date;

  @ApiProperty({
    description: 'The cum code of the product',
    type: String,
    required: false,
    example: '2015M-001234-R1',
  })
  @Prop({ type: String, required: false })
  cumCode: string;

  @ApiProperty({
    description: 'The invima status of the product',
    type: String,
    required: false,
    enum: InvimaStatus,
    example: InvimaStatus.Active,
  })
  @Prop({ type: String, enum: InvimaStatus, required: false })
  invimaStatus: InvimaStatus;

  @ApiProperty({
    description: 'The invima expiration date of the product',
    type: Date,
    required: false,
    example: '2025-12-31',
  })
  @Prop({ type: Date, required: false })
  invimaExpirationDate: Date;

  @ApiProperty({
    description: 'The medication type of the product',
    type: String,
    required: false,
    enum: MedicationType,
    example: MedicationType.Generic,
  })
  @Prop({ type: String, enum: MedicationType, required: false })
  medicationType: MedicationType;

  @ApiProperty({
    description: 'The pharmaceutical form of the product',
    type: String,
    required: false,
    example: 'TABLET',
  })
  @Prop({ type: String, required: false })
  pharmaceuticalForm: string;

  @ApiProperty({
    description: 'The active principle of the product',
    type: String,
    required: false,
    example: 'PARACETAMOL',
  })
  @Prop({ type: String, required: false })
  activePrinciple: string;

  @ApiProperty({
    description: 'The concentration of the active principle',
    type: String,
    required: false,
    example: '500 mg',
  })
  @Prop({ type: String, required: false })
  concentration: string;

  @ApiProperty({
    description: 'The commercial presentation of the product',
    type: String,
    required: false,
    example: 'Box of 10 tablets',
  })
  @Prop({ type: String, required: false })
  commercialPresentation: string;

  @ApiProperty({
    description: 'Indicates if the product is sold under medical prescription',
    type: Boolean,
    required: false,
    example: true,
  })
  @Prop({ type: Boolean, required: false, default: false })
  requiresMedicalPrescription: boolean;

  @ApiProperty({
    description: 'Indicates if the product has special control',
    type: Boolean,
    required: false,
    example: false,
  })
  @Prop({ type: Boolean, required: false, default: false })
  hasSpecialControl: boolean;

  @ApiProperty({
    description: 'The special control type if applies',
    type: String,
    required: false,
    enum: SpecialControlType,
    example: SpecialControlType.None,
  })
  @Prop({ type: String, enum: SpecialControlType, required: false })
  specialControlType: SpecialControlType;

  @ApiProperty({
    description: 'Sex applicable to the product',
    type: String,
    required: false,
    enum: Sex,
    example: Sex.Both,
  })
  @Prop({ type: String, enum: Sex, default: Sex.Both, required: false })
  applicableSex: Sex;

  @ApiProperty({
    description: 'The barcode of the product',
    type: String,
    required: false,
    example: '7701234567890',
  })
  @Prop({ type: String, required: false, unique: true })
  qrCode: string;

  @ApiProperty({
    description: 'Indicates if the product is exempt from IVA',
    type: Boolean,
    required: false,
    example: false,
  })
  @Prop({ type: Boolean, required: false, default: false })
  ivaExempt: boolean;

  @ApiProperty({
    description: 'The storage conditions of the product',
    type: String,
    required: false,
    example: 'STORE IN A COOL AND DRY PLACE',
  })
  @Prop({ type: String, required: false })
  storageConditions: string;

  @ApiProperty({
    description: 'The therapeutic indications of the product',
    type: String,
    required: false,
    example: 'Pain relief and fever reduction',
  })
  @Prop({ type: String, required: false })
  therapeuticIndications: string;

  @ApiProperty({
    description: 'The contraindications of the product',
    type: String,
    required: false,
    example: 'DO NOT ADMINISTER IN CASE OF HYPERSENSITIVITY TO PARACETAMOL',
  })
  @Prop({ type: String, required: false })
  contraindications: string;

  @ApiProperty({
    description: 'The temperature requirements of the product',
    type: String,
    required: false,
    example: 'BETWEEN 15°C AND 25°C',
  })
  @Prop({ type: String, required: false })
  temperatureRequirements: string;

  @ApiProperty({
    description: 'The price regulation by the government',
    type: Boolean,
    required: false,
    example: false,
  })
  @Prop({ type: Boolean, required: false, default: false })
  priceRegulated: boolean;

  @ApiProperty({
    description: 'The maximum regulated price if applies',
    type: Number,
    required: false,
    example: 5000,
  })
  @Prop({ type: Number, required: false, min: 0 })
  maxRegulatedPrice: number;

  @ApiProperty({
    description: 'Indicates if the product is subject to traceability',
    type: Boolean,
    required: true,
    example: false,
  })
  @Prop({ type: Boolean, required: false, default: false })
  requiresTraceability: boolean;

  @ApiProperty({
    description: 'The minimum stock level of the product',
    type: Number,
    required: false,
    example: 10,
  })
  @Prop({ type: Number, required: false, min: 0, default: 10 })
  minStockLevel: number;

  @ApiProperty({
    description: 'The status of the product',
    type: Boolean,
    required: false,
    example: true,
  })
  @Prop({ type: Boolean, required: false, default: true })
  isActive: boolean;

  @ApiProperty({
    description: 'The deleted at of the product',
    type: Date,
    required: false,
    example: '2021-01-01',
  })
  @Prop({ type: Date, default: null })
  deletedAt?: Date;

  @ApiProperty({
    description: 'The reference code of the product',
    type: String,
    required: false,
    example: 'PRD000001',
  })
  @Prop({ type: String, required: false, unique: true, default: () => 'PRD00' })
  refCode: string;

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
    example: 5000,
  })
  @Prop({ type: Number, required: false, default: 0, min: 0 })
  lastPurchasePrice?: number;

  @ApiProperty({
    type: Boolean,
    required: false,
    example: true,
    description: 'Indicates if the product is in revision',
  })
  @Prop({ type: Boolean, required: false, default: false })
  inRevision: boolean;

  //Private fields
  _id: Types.ObjectId;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ name: 1 });
ProductSchema.index({ categoryId: 1 });
ProductSchema.index({ isActive: 1 });
ProductSchema.index({ deletedAt: 1 });

/**Automatic refCode generation */
ProductSchema.pre('save', async function (next) {
  const product = this as ProductDocument;

  try {
    product.refCode = `PRD${product._id.toString().slice(0, 6)}`;

    next();
  } catch (error) {
    console.error('Error generating automatic refCode', error);
    next(error);
  }
});

ProductSchema.virtual('inventory', {
  ref: 'Inventory',
  localField: '_id',
  foreignField: 'productId',
  justOne: true,
  options: {
    lean: true,
    projection: { __v: 0, createdAt: 0, updatedAt: 0 },
  },
});

ProductSchema.virtual('movementHistory', {
  ref: 'InventoryMovement',
  localField: '_id',
  foreignField: 'productId',
  justOne: false,
});

ProductSchema.virtual('lots', {
  ref: 'InventoryLots',
  localField: '_id',
  foreignField: 'productId',
  justOne: false,
});

ProductSchema.set('toJSON', { virtuals: true });
ProductSchema.set('toObject', { virtuals: true });
