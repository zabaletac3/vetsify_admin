import { Types } from 'mongoose';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { UpdateQuotationDto } from '@shared/dtos/quotes/quotations.dto';
import { Quotation } from '@shared/schemas/quotation.schema';

// Tipo extendido que incluye operadores de MongoDB y todas las propiedades actualizables
export type QuotationUpdateData = Partial<UpdateQuotationDto> & {
  // Propiedades que pueden ser asignadas directamente (no incluidas en UpdateQuotationDto)
  approvalDate?: Date;
  approvalBy?: Types.ObjectId;
  rejectionDate?: Date;
  rejectionBy?: Types.ObjectId;
  rejectionReason?: string;
  status?: QuotationStatus;
  justificationForApproval?: string;

  // Operadores de MongoDB
  $set?: Record<string, any>;
  $unset?: Record<string, any>;
  $push?: Record<string, any>;
  $pull?: Record<string, any>;
  $addToSet?: Record<string, any>;
  arrayFilters?: Record<string, any>[];
};

export interface QuotationStateTransitionResult {
  success: boolean;
  updatedData: QuotationUpdateData;
  shouldDispatchJob?: boolean;
  jobType?: string;
  shouldEmitEvents?: boolean;
  events?: string[];
}

export interface QuotationStateContext {
  quotation: Quotation;
  userId: string;
  updateDto: UpdateQuotationDto;
}

export interface IQuotationStateHandler {
  /**
   * Nombre del estado actual
   */
  readonly stateName: QuotationStatus;

  /**
   * Obtiene los estados válidos a los que se puede transicionar desde este estado
   */
  getAllowedTransitions(): QuotationStatus[];

  /**
   * Valida si se puede transicionar al nuevo estado
   */
  canTransitionTo(newStatus: QuotationStatus): boolean;

  /**
   * Ejecuta la lógica de transición al nuevo estado
   */
  handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult>;

  /**
   * Valida reglas específicas antes de permitir la transición
   */
  validateTransition(context: QuotationStateContext): Promise<void>;
}
