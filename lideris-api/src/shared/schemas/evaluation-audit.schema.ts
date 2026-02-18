import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { AuditAction } from '@shared/enum/evaluation.enum';

import { Evaluation } from './evaluation.schema';
import { User } from './user.schema';

export type EvaluationAuditDocument = HydratedDocument<EvaluationAudit>;

@Schema({
  timestamps: true,
  collection: 'evaluation_audits',
})
export class EvaluationAudit {
  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the evaluated evaluation',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: Evaluation.name, required: true })
  evaluationId: Types.ObjectId;

  @ApiProperty({
    type: String,
    required: true,
    enum: AuditAction,
    description: 'Action performed on the evaluation',
  })
  @Prop({ type: String, enum: AuditAction, required: true })
  action: AuditAction;

  @ApiProperty({
    type: String,
    required: true,
    description: 'ID of the user who performed the action',
  })
  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true })
  performedBy: Types.ObjectId;

  @ApiProperty({
    type: Object,
    required: false,
    description: 'Previous values before the change (for UPDATE actions)',
  })
  @Prop({ type: Object, required: false })
  previousValues?: Record<string, any>;

  @ApiProperty({
    type: Object,
    required: false,
    description: 'New values after the change',
  })
  @Prop({ type: Object, required: false })
  newValues?: Record<string, any>;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Reason for the action or change',
  })
  @Prop({ type: String, required: false })
  reason?: string;

  @ApiProperty({
    type: Date,
    required: false,
    default: Date.now,
    description: 'Timestamp of the action',
  })
  @Prop({ type: Date, default: Date.now })
  timestamp: Date;

  @ApiProperty({
    type: String,
    required: false,
    description: 'IP address from which the action was performed',
  })
  @Prop({ type: String, required: false })
  ipAddress?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'User agent of the client that performed the action',
  })
  @Prop({ type: String, required: false })
  userAgent?: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Additional metadata or context for the action',
  })
  @Prop({ type: Object, required: false })
  metadata?: Record<string, any>;
}

export const EvaluationAuditSchema = SchemaFactory.createForClass(EvaluationAudit);

// Middleware for automatic timestamps and validations
EvaluationAuditSchema.pre('save', function (next) {
  // Ensure timestamp is set
  if (!this.timestamp) {
    this.timestamp = new Date();
  }

  // Validate that previousValues exists for UPDATE actions
  if (this.action === AuditAction.UPDATED && !this.previousValues) {
    return next(new Error('Previous values are required for UPDATE actions'));
  }

  // Validate that newValues exists for CREATE and UPDATE actions
  if (
    (this.action === AuditAction.CREATED || this.action === AuditAction.UPDATED) &&
    !this.newValues
  ) {
    return next(new Error('New values are required for CREATE and UPDATE actions'));
  }

  next();
});

// Additional indexes for performance
EvaluationAuditSchema.index({ evaluationId: 1, action: 1, timestamp: -1 });
EvaluationAuditSchema.index({ performedBy: 1, action: 1, timestamp: -1 });

// Default population
EvaluationAuditSchema.pre(['find', 'findOne'], function () {
  this.populate([
    { path: 'evaluationId', select: 'entityType entityId finalScore weightedAverage' },
    { path: 'performedBy', select: 'name email' },
  ]);
});
