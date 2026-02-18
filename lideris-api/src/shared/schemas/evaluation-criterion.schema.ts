import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { CriterionType, EvaluationConstants } from '@shared/enum/evaluation.enum';

export type EvaluationCriterionDocument = HydratedDocument<EvaluationCriterion>;

@Schema({
  timestamps: true,
  collection: 'evaluation_criteria',
})
export class EvaluationCriterion {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Name of the evaluation criterion',
  })
  @Prop({ type: String, required: true, trim: true })
  name: string;

  @ApiProperty({
    type: String,
    required: true,
    description: 'Detailed description of what the criterion evaluates',
  })
  @Prop({ type: String, required: true, trim: true })
  description: string;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: 1,
    maximum: 100,
    description: 'Weight percentage of the criterion in the total evaluation',
  })
  @Prop({
    type: Number,
    required: true,
    min: 1,
    max: 100,
  })
  weight: number;

  @ApiProperty({
    type: String,
    required: true,
    enum: CriterionType,
    description: 'Type of criterion (rating, boolean, options, text)',
  })
  @Prop({
    type: String,
    enum: CriterionType,
    required: true,
  })
  type: CriterionType;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Options for multiple choice questions',
  })
  @Prop({ type: [String], required: false })
  options?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    default: true,
    description: 'Indicates if the criterion is mandatory',
  })
  @Prop({ type: Boolean, default: true })
  required: boolean;

  @ApiProperty({
    type: Number,
    required: false,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MIN_SCORE,
    description: 'Minimum allowed score',
  })
  @Prop({
    type: Number,
    min: EvaluationConstants.MIN_SCORE,
    max: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MIN_SCORE,
  })
  minValue: number;

  @ApiProperty({
    type: Number,
    required: false,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MAX_SCORE,
    description: 'Maximum allowed score',
  })
  @Prop({
    type: Number,
    min: EvaluationConstants.MIN_SCORE,
    max: EvaluationConstants.MAX_SCORE,
    default: EvaluationConstants.MAX_SCORE,
  })
  maxValue: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Instructions for evaluating this criterion',
  })
  @Prop({ type: String, required: false })
  instructions?: string;

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Category tags for grouping criteria',
  })
  @Prop({ type: [String], required: false })
  category?: string[];

  @ApiProperty({
    type: Boolean,
    required: false,
    default: true,
    description: 'Indicates if the criterion is active',
  })
  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Company ID that owns this criterion',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: false })
  companyId?: Types.ObjectId;
}

export const EvaluationCriterionSchema = SchemaFactory.createForClass(EvaluationCriterion);

// Middleware for validations
EvaluationCriterionSchema.pre('validate', function (next) {
  // Validate that options are provided for OPTIONS type
  if (this.type === CriterionType.OPTIONS && (!this.options || this.options.length === 0)) {
    return next(new Error('Options type criteria must have at least one option'));
  }

  // Validate that minValue <= maxValue
  if (this.minValue > this.maxValue) {
    return next(new Error('Minimum value must be less than or equal to maximum value'));
  }

  // Validate weight is positive
  if (this.weight <= 0) {
    return next(new Error('Weight must be positive'));
  }

  next();
});

// Additional indexes
EvaluationCriterionSchema.index({ companyId: 1, isActive: 1 });
EvaluationCriterionSchema.index({ category: 1, isActive: 1 });
