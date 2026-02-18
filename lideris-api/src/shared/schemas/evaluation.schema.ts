import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import {
  EvaluatableEntityType,
  EvaluationType,
  EvaluationStatus,
  EvaluationConstants,
} from '@shared/enum/evaluation.enum';

import { User } from './user.schema';
import { Company } from './company.schema';

export type EvaluationDocument = HydratedDocument<Evaluation>;

@Schema({ _id: false })
export class EvaluationResponse {
  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the criterion evaluated',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: 'EvaluationCriterion' })
  criterionId: Types.ObjectId;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    description: 'Score granted to the criterion',
  })
  @Prop({
    type: Number,
    required: true,
    min: EvaluationConstants.MIN_SCORE,
    max: EvaluationConstants.MAX_SCORE,
  })
  score: number;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Specific comment for this criterion',
  })
  @Prop({ type: String, required: false })
  comment?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date of response to the criterion',
  })
  @Prop({ type: Date, required: false, default: Date.now })
  respondedAt?: Date;
}

@Schema({
  timestamps: true,
  collection: 'evaluations',
})
export class Evaluation {
  @ApiProperty({
    type: String,
    required: true,
    enum: EvaluatableEntityType,
    description: 'Type of evaluated entity',
  })
  @Prop({ type: String, required: true, enum: EvaluatableEntityType })
  entityType: EvaluatableEntityType;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the evaluated entity (polymorphic)',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: true, refPath: 'entityType' })
  entityId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the evaluation template used',
  })
  @Prop({ type: SchemaTypes.ObjectId, required: true, ref: 'EvaluationTemplate' })
  templateId: Types.ObjectId;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    description: 'Simple average final score',
  })
  @Prop({
    type: Number,
    required: true,
    min: EvaluationConstants.MIN_SCORE,
    max: EvaluationConstants.MAX_SCORE,
  })
  finalScore: number;

  @ApiProperty({
    type: Number,
    required: true,
    minimum: EvaluationConstants.MIN_SCORE,
    maximum: EvaluationConstants.MAX_SCORE,
    description: 'Weighted average final score according to criterion weights',
  })
  @Prop({
    type: Number,
    required: true,
    min: EvaluationConstants.MIN_SCORE,
    max: EvaluationConstants.MAX_SCORE,
  })
  weightedAverage: number;

  @ApiProperty({
    type: [EvaluationResponse],
    required: true,
    description: 'Responses to the evaluation criteria',
  })
  @Prop({ type: [EvaluationResponse], required: true })
  responses: EvaluationResponse[];

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the user who performed the evaluation',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  evaluatedBy: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the company to which the evaluation belongs',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: true })
  companyId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationStatus,
    default: EvaluationStatus.ACTIVE,
    description: 'Status of the evaluation',
  })
  @Prop({ type: String, enum: EvaluationStatus, default: EvaluationStatus.ACTIVE })
  status: EvaluationStatus;

  @ApiProperty({
    type: String,
    required: false,
    enum: EvaluationType,
    description: 'Type of evaluation',
  })
  @Prop({ type: String, enum: EvaluationType, required: false })
  evaluationType?: EvaluationType;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date of evaluation (may differ from createdAt)',
  })
  @Prop({ type: Date, required: false })
  evaluatedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'General comments about the evaluation',
  })
  @Prop({ type: String, required: false })
  comments?: string;

  @ApiProperty({
    type: Date,
    required: false,
    description: 'Date of archiving (if applicable)',
  })
  @Prop({ type: Date, required: false })
  archivedAt?: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Reason for archiving',
  })
  @Prop({ type: String, required: false })
  archiveReason?: string;

  @ApiProperty({
    type: Object,
    required: false,
    description: 'Additional metadata for the evaluation',
  })
  @Prop({ type: Object, required: false })
  metadata?: Record<string, any>;
}

export const EvaluationSchema = SchemaFactory.createForClass(Evaluation);
export const EvaluationResponseSchema = SchemaFactory.createForClass(EvaluationResponse);

// Additional indexes for optimization
EvaluationSchema.index({ 'responses.criterionId': 1 });
EvaluationSchema.index({ evaluatedBy: 1, entityType: 1 });
EvaluationSchema.index({ companyId: 1, entityType: 1, status: 1 });

// Middleware for automatic validations
EvaluationSchema.pre('save', function (next) {
  // Validate that the sum of scores of responses coincides with the average
  if (this.responses && this.responses.length > 0) {
    const totalScore = this.responses.reduce((sum, response) => sum + response.score, 0);
    const calculatedAverage = Math.round((totalScore / this.responses.length) * 100) / 100;

    if (!this.finalScore) {
      this.finalScore = calculatedAverage;
    }
  }

  // Set evaluation date if it does not exist
  if (!this.evaluatedAt) {
    this.evaluatedAt = new Date();
  }

  next();
});

EvaluationSchema.pre(['find', 'findOne'], function () {
  this.populate([
    { path: 'evaluatedBy', select: 'name email' },
    { path: 'responses.criterionId', select: 'name description weight' },
  ]);
});
