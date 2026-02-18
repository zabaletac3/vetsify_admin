import { ApiProperty } from '@nestjs/swagger';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes } from 'mongoose';
import { FieldType, SignatureRole, SourceEntity } from '@shared/enum/clinical-format.enum';

/* =========================
 *  VISIBILITY RULES
 * ========================= */

/**
 * Simple visibility rule for fields
 * Defines when a field should be visible based on other field values
 */
@Schema({ _id: false, versionKey: false })
export class VisibilityRule {
  @ApiProperty({
    description: 'Field path to observe (e.g. consent.result, patient.age)',
    example: 'consent.result',
  })
  @Prop({ type: String, required: true })
  field: string;

  @ApiProperty({
    required: false,
    description: 'Field value must equal this value',
    example: 'ACCEPTED',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  eq?: any;

  @ApiProperty({
    required: false,
    description: 'Field value must not equal this value',
    example: 'REJECTED',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  neq?: any;

  @ApiProperty({
    required: false,
    type: [Object],
    description: 'Field value must be in this array',
    example: ['ACCEPTED', 'PENDING'],
  })
  @Prop({ required: false })
  in?: any[];

  @ApiProperty({
    required: false,
    description: 'Field value must contain this substring',
    example: 'urgent',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  contains?: any;
}

export type VisibilityRuleDocument = HydratedDocument<VisibilityRule>;
export const VisibilityRuleSchema = SchemaFactory.createForClass(VisibilityRule);

/**
 * Group of conditions for complex logic
 * Allows combining multiple visibility rules with AND/OR/NOT logic
 */
@Schema({ _id: false, versionKey: false })
export class VisibilityGroup {
  @ApiProperty({
    enum: ['ALL', 'ANY', 'NONE'],
    default: 'ALL',
    description: 'Logic operator for combining rules',
    example: 'ALL',
  })
  @Prop({ type: String, enum: ['ALL', 'ANY', 'NONE'], default: 'ALL' })
  logic: 'ALL' | 'ANY' | 'NONE';

  @ApiProperty({
    type: [VisibilityRule],
    description: 'Array of visibility rules to combine',
    example: [
      { field: 'patient.age', gte: 18 },
      { field: 'consent.type', eq: 'INFORMED' },
    ],
  })
  @Prop({ type: [VisibilityRuleSchema], default: [] })
  rules: VisibilityRule[];
}

export type VisibilityGroupDocument = HydratedDocument<VisibilityGroup>;
export const VisibilityGroupSchema = SchemaFactory.createForClass(VisibilityGroup);

/* =========================
 *  VALIDATIONS
 * ========================= */

/**
 * Field validation rules
 * Defines validation constraints for form fields
 */
@Schema({ _id: false, versionKey: false })
export class FieldValidators {
  @ApiProperty({
    required: false,
    default: false,
    description: 'Whether the field is required',
    example: true,
  })
  @Prop({ type: Boolean, required: false })
  required?: boolean;

  @ApiProperty({
    required: false,
    description: 'Minimum numeric value',
    example: 0,
  })
  @Prop({ required: false })
  min?: number;

  @ApiProperty({
    required: false,
    description: 'Maximum numeric value',
    example: 100,
  })
  @Prop({ required: false })
  max?: number;

  @ApiProperty({
    required: false,
    description: 'Minimum string length',
    example: 2,
  })
  @Prop({ required: false })
  minLength?: number;

  @ApiProperty({
    required: false,
    description: 'Maximum string length',
    example: 255,
  })
  @Prop({ required: false })
  maxLength?: number;

  @ApiProperty({
    required: false,
    description: 'Regular expression pattern for validation',
    example: '^[0-9]{10}$',
  })
  @Prop({ required: false })
  pattern?: string;

  @ApiProperty({
    required: false,
    description: 'Suggested input format (for display purposes)',
    example: 'DD/MM/YYYY',
  })
  @Prop({ required: false })
  format?: string;

  @ApiProperty({
    required: false,
    description: 'Custom validation message',
    example: 'Please enter a valid email address',
  })
  @Prop({ required: false })
  message?: string;
}

export type FieldValidatorsDocument = HydratedDocument<FieldValidators>;
export const FieldValidatorsSchema = SchemaFactory.createForClass(FieldValidators);

/* =========================
 *  UI CONFIGURATION
 * ========================= */

/**
 * User interface configuration for form fields
 * Controls how fields are displayed and behave in the UI
 */
@Schema({ _id: false, versionKey: false })
export class FieldUi {
  @ApiProperty({
    required: false,
    example: '100%',
    description: 'Field width (CSS value or number)',
    examples: ['100%', '200px', 300],
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  width?: string | number;

  @ApiProperty({
    required: false,
    example: 3,
    description: 'Number of rows for textarea fields',
    minimum: 1,
    maximum: 20,
  })
  @Prop({ required: false })
  rows?: number;

  @ApiProperty({
    required: false,
    description: 'Placeholder text for input fields',
    example: 'Enter your full name',
  })
  @Prop({ required: false })
  placeholder?: string;

  @ApiProperty({
    required: false,
    description: 'Help text displayed below the field',
    example: 'This field is required for processing',
  })
  @Prop({ required: false })
  helpText?: string;

  @ApiProperty({
    required: false,
    description: 'Tooltip text shown on hover',
    example: 'Click to see more information',
  })
  @Prop({ required: false })
  tooltip?: string;

  @ApiProperty({
    required: false,
    example: '999.999.999-9',
    description: 'Input mask pattern for formatting',
    examples: ['999.999.999-9', '(999) 999-9999', '99/99/9999'],
  })
  @Prop({ required: false })
  mask?: string;

  @ApiProperty({
    required: false,
    enum: ['horizontal', 'vertical'],
    description: 'Layout orientation for radio buttons and checkboxes',
    example: 'horizontal',
  })
  @Prop({ required: false, enum: ['horizontal', 'vertical'] })
  orientation?: 'horizontal' | 'vertical';

  @ApiProperty({
    required: false,
    description: 'Icon identifier (icon name, emoji, or icon kit reference)',
    example: 'user',
  })
  @Prop({ required: false })
  icon?: string;

  @ApiProperty({
    required: false,
    description: 'Number of columns this field spans in grid layout',
    example: 2,
    minimum: 1,
    maximum: 12,
  })
  @Prop({ required: false })
  colSpan?: number;

  @ApiProperty({
    required: false,
    description: 'Number of rows this field spans in grid layout',
    example: 2,
    minimum: 1,
    maximum: 6,
  })
  @Prop({ required: false })
  rowSpan?: number;

  @ApiProperty({
    required: false,
    description: 'Display order (lower numbers appear first)',
    example: 1,
  })
  @Prop({ required: false })
  order?: number;

  @ApiProperty({
    required: false,
    enum: ['start', 'center', 'end', 'stretch'],
    description: 'Alignment within the grid cell',
    example: 'start',
  })
  @Prop({ required: false, enum: ['start', 'center', 'end', 'stretch'] })
  align?: 'start' | 'center' | 'end' | 'stretch';

  @ApiProperty({
    required: false,
    description: 'CSS classes to apply to the field',
    example: 'custom-field-class',
  })
  @Prop({ required: false })
  className?: string;

  @ApiProperty({
    required: false,
    description: 'Whether the field is disabled',
    example: false,
  })
  @Prop({ required: false })
  disabled?: boolean;

  @ApiProperty({
    required: false,
    description: 'Whether the field is read-only',
    example: false,
  })
  @Prop({ required: false })
  readonly?: boolean;
}

export type FieldUiDocument = HydratedDocument<FieldUi>;
export const FieldUiSchema = SchemaFactory.createForClass(FieldUi);

/* =========================
 *  OPTIONS AND BINDING
 * ========================= */

/**
 * Option for selection fields (SELECT, RADIO, CHECKBOX)
 * Defines available choices for user selection
 */
@Schema({ _id: false, versionKey: false })
export class FieldOption {
  @ApiProperty({
    description: 'Option value (what gets stored)',
    example: 'MALE',
  })
  @Prop({ required: true, type: SchemaTypes.Mixed })
  value: any;

  @ApiProperty({
    required: false,
    description: 'Display label for the option',
    example: 'Male',
  })
  @Prop({ required: false })
  label?: string;

  @ApiProperty({
    required: false,
    description: 'Tooltip text shown on hover for this option',
    example: 'Select if the patient is male',
  })
  @Prop({ required: false })
  tooltip?: string;

  @ApiProperty({
    required: false,
    description: 'Whether this option is disabled',
    example: false,
  })
  @Prop({ required: false })
  disabled?: boolean;

  @ApiProperty({
    required: false,
    description: 'Icon for this option',
    example: 'male',
  })
  @Prop({ required: false })
  icon?: string;
}

export type FieldOptionDocument = HydratedDocument<FieldOption>;
export const FieldOptionSchema = SchemaFactory.createForClass(FieldOption);

/**
 * Binding for auto-fill functionality
 * Defines how fields get automatically populated from other data sources
 */
@Schema({ _id: false, versionKey: false })
export class FieldBind {
  @ApiProperty({
    required: false,
    enum: SourceEntity,
    description: 'Source entity to bind data from',
    example: 'PATIENT',
  })
  @Prop({ required: false, enum: SourceEntity })
  from?: SourceEntity;

  @ApiProperty({
    required: false,
    description: 'Path to the data within the source context',
    example: 'personalData.fullName',
  })
  @Prop({ required: false })
  path?: string;

  @ApiProperty({
    required: false,
    example: 'diffYears(now(), patient.birthDate)',
    description: 'Formula to calculate the field value dynamically',
  })
  @Prop({ required: false })
  formula?: string;

  @ApiProperty({
    required: false,
    description: 'Whether to update the field when source data changes',
    example: true,
  })
  @Prop({ required: false })
  autoUpdate?: boolean;

  @ApiProperty({
    required: false,
    description: 'Default value if source data is not available',
    example: 'N/A',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  defaultValue?: any;
}

export type FieldBindDocument = HydratedDocument<FieldBind>;
export const FieldBindSchema = SchemaFactory.createForClass(FieldBind);

/**
 * Column definition for table fields
 * Defines the structure and behavior of table columns
 */
@Schema({ _id: false, versionKey: false })
export class TableColumn {
  @ApiProperty({
    example: 'action',
    description: 'Unique identifier for the column',
    pattern: '^[a-zA-Z][a-zA-Z0-9_]*$',
  })
  @Prop({ required: true })
  key: string;

  @ApiProperty({
    example: 'Action',
    description: 'Display label for the column header',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: true })
  label: string;

  @ApiProperty({
    enum: FieldType,
    description: 'Data type for the column content',
    example: 'TEXT',
  })
  @Prop({ enum: FieldType, required: true })
  type: FieldType;

  @ApiProperty({
    type: FieldUi,
    description: 'UI configuration for the column',
    required: false,
  })
  @Prop({ type: FieldUiSchema })
  ui?: FieldUi;

  @ApiProperty({
    type: FieldValidators,
    description: 'Validation rules for the column',
    required: false,
  })
  @Prop({ type: FieldValidatorsSchema })
  validators?: FieldValidators;

  @ApiProperty({
    type: [FieldOption],
    description: 'Available options for selection columns',
    required: false,
  })
  @Prop({ type: [FieldOptionSchema] })
  options?: FieldOption[];

  @ApiProperty({
    required: false,
    description: 'Whether the column is sortable',
    example: true,
  })
  @Prop({ required: false })
  sortable?: boolean;

  @ApiProperty({
    required: false,
    description: 'Whether the column is filterable',
    example: true,
  })
  @Prop({ required: false })
  filterable?: boolean;

  @ApiProperty({
    required: false,
    description: 'Default width for the column',
    example: '150px',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  width?: string | number;
}

export type TableColumnDocument = HydratedDocument<TableColumn>;
export const TableColumnSchema = SchemaFactory.createForClass(TableColumn);

/* =========================
 *  FIELD DEFINITIONS
 * ========================= */

/**
 * Field definition for dynamic forms
 * Defines the structure, behavior, and validation of form fields
 */
@Schema({ _id: false, versionKey: false })
export class FieldDef {
  @ApiProperty({
    example: 'patient.full_name',
    description: 'Unique field identifier (dot notation supported)',
    pattern: '^[a-zA-Z][a-zA-Z0-9_.]*$',
  })
  @Prop({ type: String, required: true })
  key: string;

  @ApiProperty({
    example: 'Patient full name',
    description: 'Display label for the field',
    minLength: 1,
    maxLength: 200,
  })
  @Prop({ type: String, required: true })
  label: string;

  @ApiProperty({
    enum: FieldType,
    description: 'Field data type determining input behavior',
    example: 'TEXT',
  })
  @Prop({ type: String, enum: FieldType, required: true })
  type: FieldType;

  @ApiProperty({
    type: FieldUi,
    description: 'User interface configuration',
    required: false,
  })
  @Prop({ type: FieldUiSchema })
  ui?: FieldUi;

  @ApiProperty({
    type: FieldValidators,
    description: 'Validation rules and constraints',
    required: false,
  })
  @Prop({ type: FieldValidatorsSchema })
  validators?: FieldValidators;

  @ApiProperty({
    type: VisibilityRule,
    description: 'Simple visibility condition',
    required: false,
  })
  @Prop({ type: VisibilityRuleSchema })
  visibility?: VisibilityRule;

  @ApiProperty({
    type: VisibilityGroup,
    description: 'Complex visibility conditions with logic operators',
    required: false,
  })
  @Prop({ type: VisibilityGroupSchema })
  visibilityGroup?: VisibilityGroup;

  @ApiProperty({
    type: FieldBind,
    description: 'Auto-fill configuration from data sources',
    required: false,
  })
  @Prop({ type: FieldBindSchema })
  bind?: FieldBind;

  @ApiProperty({
    type: [FieldOption],
    description: 'Available options for selection fields',
    required: false,
  })
  @Prop({ type: [FieldOptionSchema] })
  options?: FieldOption[];

  @ApiProperty({
    required: false,
    description: 'Static value for PARAGRAPH/RICHTEXT fields',
    example: 'This is a static text block',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  value?: any;

  @ApiProperty({
    required: false,
    description: 'Default value when field is first rendered',
    example: 'Enter your name here',
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  defaultValue?: any;

  @ApiProperty({
    type: [TableColumn],
    description: 'Column definitions for TABLE type fields',
    required: false,
  })
  @Prop({ type: [TableColumnSchema] })
  columns?: TableColumn[];

  @ApiProperty({
    required: false,
    default: 1,
    description: 'Maximum number of files for ATTACHMENT fields',
    minimum: 1,
    maximum: 10,
  })
  @Prop({ required: false })
  maxFiles?: number;

  @ApiProperty({
    required: false,
    default: 10,
    description: 'Maximum file size in MB for ATTACHMENT fields',
    minimum: 0.1,
    maximum: 100,
  })
  @Prop({ required: false })
  maxSizeMB?: number;

  @ApiProperty({
    type: [String],
    description: 'Allowed MIME types for ATTACHMENT fields',
    example: ['image/jpeg', 'image/png', 'application/pdf'],
    required: false,
  })
  @Prop({ type: [String], required: false })
  mimeTypes?: string[];

  @ApiProperty({
    required: false,
    description: 'Help text or instructions for the field',
    example: 'Enter your full legal name as it appears on your ID',
  })
  @Prop({ required: false })
  description?: string;

  @ApiProperty({
    required: false,
    description: 'Whether the field is conditionally required',
    example: false,
  })
  @Prop({ required: false })
  conditionalRequired?: boolean;
}

export type FieldDefDocument = HydratedDocument<FieldDef>;
export const FieldDefSchema = SchemaFactory.createForClass(FieldDef);

/**
 * Section definition for form organization
 * Groups related fields together with layout and behavior options
 */
@Schema({ _id: false, versionKey: false })
export class SectionDef {
  @ApiProperty({
    example: 'personal_data',
    description: 'Unique section identifier',
    pattern: '^[a-zA-Z][a-zA-Z0-9_]*$',
  })
  @Prop({ required: true })
  key: string;

  @ApiProperty({
    example: 'Personal Data',
    description: 'Section display title',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: true })
  title: string;

  @ApiProperty({
    required: false,
    description: 'Optional section description or instructions',
    example: 'Please provide your personal information below',
  })
  @Prop({ required: false })
  description?: string;

  @ApiProperty({
    description: 'Number of columns for grid layout (1-12)',
    example: 2,
    required: false,
    minimum: 1,
    maximum: 12,
  })
  @Prop({ required: false })
  gridColumns?: number;

  @ApiProperty({
    description: 'Whether the section can be collapsed/expanded in UI',
    required: false,
    default: false,
  })
  @Prop({ required: false, default: false })
  collapsible?: boolean;

  @ApiProperty({
    type: [FieldDef],
    description: 'Fields contained within this section',
    required: false,
  })
  @Prop({ type: [FieldDefSchema], default: [] })
  fields: FieldDef[];

  @ApiProperty({
    required: false,
    description: 'Whether the section is conditionally visible',
    example: false,
  })
  @Prop({ required: false })
  conditional?: boolean;

  @ApiProperty({
    required: false,
    description: 'CSS classes to apply to the section',
    example: 'highlighted-section',
  })
  @Prop({ required: false })
  className?: string;

  @ApiProperty({
    required: false,
    description: 'Display order for the section',
    example: 1,
  })
  @Prop({ required: false })
  order?: number;
}

export type SectionDefDocument = HydratedDocument<SectionDef>;
export const SectionDefSchema = SchemaFactory.createForClass(SectionDef);

/**
 * Signature rule for digital signatures
 * Defines who must sign and under what conditions
 */
@Schema({ _id: false, versionKey: false })
export class SignatureRule {
  @ApiProperty({
    enum: SignatureRole,
    description: 'Role of the person who must sign',
    example: 'PATIENT',
  })
  @Prop({ enum: SignatureRole, required: true })
  role: SignatureRole;

  @ApiProperty({
    example: 'patient_signature',
    description: 'Unique identifier for the signature field',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: true })
  key: string;

  @ApiProperty({
    example: 'patient_name',
    description: 'Unique identifier for the signature field name',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: false })
  keyName?: string;

  @ApiProperty({
    example: 'patient_document',
    description: 'Unique identifier for the signature field document',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: false })
  keyDocument?: string;

  @ApiProperty({
    example: 'Patient signature',
    description: 'Display label for the signature field',
    minLength: 1,
    maxLength: 100,
  })
  @Prop({ required: true })
  label: string;

  @ApiProperty({
    default: false,
    description: 'Whether this signature is mandatory',
    example: true,
  })
  @Prop({ default: false })
  required: boolean;

  @ApiProperty({
    default: 1,
    description: 'Number of signatures required from this role',
    minimum: 1,
    maximum: 5,
  })
  @Prop({ default: 1 })
  count: number;

  @ApiProperty({
    type: VisibilityRule,
    description: 'Simple condition for when this signature is required',
    required: false,
  })
  @Prop({ type: VisibilityRuleSchema })
  visibility?: VisibilityRule;

  @ApiProperty({
    type: VisibilityGroup,
    description: 'Complex conditions for when this signature is required',
    required: false,
  })
  @Prop({ type: VisibilityGroupSchema })
  visibilityGroup?: VisibilityGroup;

  @ApiProperty({
    required: false,
    description: 'Additional instructions for the signer',
    example: 'Please sign with your full legal name',
  })
  @Prop({ required: false })
  instructions?: string;

  @ApiProperty({
    required: false,
    description: 'Order of appearance in the signature list',
    example: 1,
  })
  @Prop({ required: false })
  order?: number;
}

export type SignatureRuleDocument = HydratedDocument<SignatureRule>;
export const SignatureRuleSchema = SchemaFactory.createForClass(SignatureRule);

/**
 * Text block for headers, footers, and content sections
 * Supports multiple text formats for rich content display
 */
@Schema({ _id: false, versionKey: false })
export class TextBlock {
  @ApiProperty({
    example: 'header',
    description: 'Unique identifier for the text block',
    pattern: '^[a-zA-Z][a-zA-Z0-9_]*$',
  })
  @Prop({ required: true })
  key: string;

  @ApiProperty({
    enum: ['markdown', 'html', 'text'],
    description: 'Text format for rendering',
    example: 'markdown',
  })
  @Prop({ enum: ['markdown', 'html', 'text'], default: 'markdown' })
  format: 'markdown' | 'html' | 'text';

  @ApiProperty({
    example: '# IPS Clínica Reina Catalina S.A.S.\n**Formato:** {{template.code}}',
    description: 'Text content with formatting',
    minLength: 1,
  })
  @Prop({ required: true })
  body: string;

  @ApiProperty({
    required: false,
    description: 'CSS classes to apply to the text block',
    example: 'header-text',
  })
  @Prop({ required: false })
  className?: string;

  @ApiProperty({
    required: false,
    description: 'Whether the text block is conditionally visible',
    example: false,
  })
  @Prop({ required: false })
  conditional?: boolean;

  @ApiProperty({
    required: false,
    description: 'Display order for the text block',
    example: 1,
  })
  @Prop({ required: false })
  order?: number;
}

export type TextBlockDocument = HydratedDocument<TextBlock>;
export const TextBlockSchema = SchemaFactory.createForClass(TextBlock);

/**
 * Layout configuration for document rendering
 * Controls page layout, styling, and presentation options
 */
@Schema({ _id: false, versionKey: false })
export class LayoutHints {
  @ApiProperty({
    required: false,
    description: 'URL or path to the organization logo',
    example: 'https://example.com/logo.png',
  })
  @Prop({ required: false })
  logoUrl?: string;

  @ApiProperty({
    required: false,
    default: true,
    description: 'Whether to show page numbers in the document',
    example: true,
  })
  @Prop({ required: false, default: true })
  showPageNumbers?: boolean;

  @ApiProperty({
    required: false,
    enum: ['portrait', 'landscape'],
    default: 'portrait',
    description: 'Page orientation for printing/PDF generation',
    example: 'portrait',
  })
  @Prop({
    required: false,
    enum: ['portrait', 'landscape'],
    default: 'portrait',
  })
  pageOrientation?: 'portrait' | 'landscape';

  @ApiProperty({
    required: false,
    enum: ['A4', 'LETTER', 'LEGAL'],
    default: 'A4',
    description: 'Page size for printing/PDF generation',
    example: 'A4',
  })
  @Prop({ required: false, enum: ['A4', 'LETTER', 'LEGAL'], default: 'A4' })
  pageSize?: 'A4' | 'LETTER' | 'LEGAL';

  @ApiProperty({
    required: false,
    description: 'Page margins in points (1 inch = 72 points)',
    example: { top: 24, right: 18, bottom: 24, left: 18 },
    type: 'object',
    properties: {
      top: { type: 'number', minimum: 0 },
      right: { type: 'number', minimum: 0 },
      bottom: { type: 'number', minimum: 0 },
      left: { type: 'number', minimum: 0 },
    },
  })
  @Prop({ required: false, type: SchemaTypes.Mixed })
  margins?: { top: number; right: number; bottom: number; left: number };

  @ApiProperty({
    required: false,
    description: 'Watermark text or image URL for the document',
    example: 'CONFIDENTIAL',
    nullable: true,
  })
  @Prop({ required: false })
  watermark?: string | null;

  @ApiProperty({
    required: false,
    example: 'light',
    description: 'Visual theme for the document',
    enum: ['light', 'dark', 'medical', 'corporate'],
  })
  @Prop({ required: false })
  theme?: string;

  @ApiProperty({
    required: false,
    description: 'Font family for the document',
    example: 'Arial, sans-serif',
  })
  @Prop({ required: false })
  fontFamily?: string;

  @ApiProperty({
    required: false,
    description: 'Base font size in points',
    example: 12,
    minimum: 8,
    maximum: 24,
  })
  @Prop({ required: false })
  fontSize?: number;

  @ApiProperty({
    required: false,
    description: 'Line height multiplier',
    example: 1.5,
    minimum: 1.0,
    maximum: 3.0,
  })
  @Prop({ required: false })
  lineHeight?: number;

  @ApiProperty({
    required: false,
    description: 'Header height in points',
    example: 50,
    minimum: 0,
    maximum: 200,
  })
  @Prop({ required: false })
  headerHeight?: number;

  @ApiProperty({
    required: false,
    description: 'Footer height in points',
    example: 30,
    minimum: 0,
    maximum: 200,
  })
  @Prop({ required: false })
  footerHeight?: number;
}

export type LayoutHintsDocument = HydratedDocument<LayoutHints>;
export const LayoutHintsSchema = SchemaFactory.createForClass(LayoutHints);
