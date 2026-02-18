import { ApiProperty } from '@nestjs/swagger';

export enum EvaluatableEntityType {
  SUPPLIER = 'Supplier',
  USER = 'User',
  PRODUCT = 'Product',
  SERVICE = 'Service',
  PURCHASE_ORDER = 'PurchaseOrder',
}

export enum EvaluationType {
  PERFORMANCE = 'performance',
  QUALITY = 'quality',
  SATISFACTION = 'satisfaction',
  COMPLIANCE = 'compliance',
}

export enum EvaluationStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  DELETED = 'deleted',
  COMPLETED = 'completed',
}

export enum CriterionType {
  RATING = 'rating',
  BOOLEAN = 'boolean',
  OPTIONS = 'options',
  TEXT = 'text',
}

export enum AuditAction {
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted',
  RESTORED = 'restored',
}

export enum EvaluationTemplateType {
  STANDARD = 'standard',
  CUSTOM = 'custom',
  SYSTEM = 'system',
}

export enum EvaluationPeriodType {
  ONE_TIME = 'one_time',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
}

export class EvaluationConstants {
  public static readonly MIN_SCORE = 0;
  public static readonly MAX_SCORE = 5;
  public static readonly DEFAULT_WEIGHT = 100;
  public static readonly MAX_CRITERIA_PER_TEMPLATE = 20;
  public static readonly MIN_CRITERIA_PER_TEMPLATE = 1;
}
