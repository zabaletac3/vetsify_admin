import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  EvaluatableEntityType,
  EvaluationTemplateType,
  EvaluationConstants,
} from '@shared/enum/evaluation.enum';

import { EvaluationCriterion, EvaluationCriterionSchema } from './evaluation-criterion.schema';
import { User } from './user.schema';
import { Company } from './company.schema';

export type EvaluationTemplateDocument = HydratedDocument<EvaluationTemplate>;

@Schema({
  timestamps: true,
  collection: 'evaluation_templates',
})
export class EvaluationTemplate {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Descriptive name of the template',
  })
  @Prop({ type: String, required: true, trim: true })
  name: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Detailed description of the template purpose',
  })
  @Prop({ type: String, required: true, trim: true })
  description: string;

  @ApiProperty({
    type: String,
    required: true,
    enum: EvaluatableEntityType,
    description: 'Entity type to which this template applies',
  })
  @Prop({ type: String, required: true, enum: EvaluatableEntityType })
  applicableEntityType: EvaluatableEntityType;

  @ApiProperty({
    type: [EvaluationCriterion],
    required: true,
    description: 'Evaluation criteria included in the template',
  })
  @Prop({
    type: [SchemaTypes.ObjectId],
    required: true,
    ref: EvaluationCriterion.name,
  })
  criteria: Types.ObjectId[];

  @ApiProperty({
    type: Boolean,
    required: false,
    default: true,
    description: 'Indicates if the template is active for use',
  })
  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @ApiProperty({
    type: Number,
    required: false,
    default: EvaluationConstants.DEFAULT_WEIGHT,
    description: 'Total weight sum of all criteria (should be 100)',
  })
  @Prop({
    type: Number,
    default: EvaluationConstants.DEFAULT_WEIGHT,
    validate: [validateTotalWeight],
  })
  totalWeight: number;

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationTemplateType,
    default: EvaluationTemplateType.CUSTOM,
    description: 'Template type',
  })
  @Prop({
    type: String,
    enum: EvaluationTemplateType,
    default: EvaluationTemplateType.CUSTOM,
  })
  type: EvaluationTemplateType;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Template version for change control',
  })
  @Prop({ type: String, required: false })
  version?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Tags for classification and search',
  })
  @Prop({ type: [String], required: false })
  tags?: string[];

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Last modification date',
  })
  @Prop({ type: Date, required: false })
  lastModifiedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'ID of the user who last modified',
  })
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: User.name,
    required: false,
  })
  lastModifiedBy?: Types.ObjectId;
}

// Validation functions
function validateCriteriaArray(criteria: EvaluationCriterion[]): boolean {
  return (
    criteria.length >= EvaluationConstants.MIN_CRITERIA_PER_TEMPLATE &&
    criteria.length <= EvaluationConstants.MAX_CRITERIA_PER_TEMPLATE
  );
}

function validateTotalWeight(totalWeight: number): boolean {
  return Math.abs(totalWeight - EvaluationConstants.DEFAULT_WEIGHT) < 0.01; // Allow small differences due to rounding
}

export const EvaluationTemplateSchema = SchemaFactory.createForClass(EvaluationTemplate);

// Middleware for automatic calculations
// EvaluationTemplateSchema.pre('save', function (next) {
//   // Calculate totalWeight if not defined
//   if (!this.totalWeight && this.criteria) {
//     this.totalWeight = this.criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
//   }

//   // Set version if it doesn't exist
//   if (!this.version) {
//     this.version = '1.0.0';
//   }

//   // Update modification date
//   this.lastModifiedAt = new Date();

//   next();
// });

// Middleware for additional validations
// EvaluationTemplateSchema.pre('validate', function (next) {
//   // Validate that criterion names are unique
//   if (this.criteria) {
//     const criterionNames = this.criteria.map((c) => c.name.toLowerCase());
//     const uniqueNames = new Set(criterionNames);

//     if (criterionNames.length !== uniqueNames.size) {
//       return next(new Error('Criterion names must be unique within a template'));
//     }
//   }

//   next();
// });

// Additional indexes
EvaluationTemplateSchema.index({
  companyId: 1,
  applicableEntityType: 1,
  isActive: 1,
});
EvaluationTemplateSchema.index({ tags: 1 });
EvaluationTemplateSchema.index({ 'criteria.name': 1 });

// Default population
// EvaluationTemplateSchema.pre(['find', 'findOne'], function () {
//   this.populate([
//     { path: 'createdBy', select: 'name email' },
//     { path: 'lastModifiedBy', select: 'name email' },
//   ]);
// });
