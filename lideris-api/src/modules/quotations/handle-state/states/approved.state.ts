import { HttpException, HttpStatus } from '@nestjs/common';
import { QuotationStatus } from '@shared/enum/quotations.enum';

import {
  QuotationStateContext,
  QuotationStateTransitionResult,
  QuotationUpdateData,
} from '../interfaces/quotation-state-handler.interface';

import { BaseQuotationState } from './base-quotation.state';

export class ApprovedState extends BaseQuotationState {
  readonly stateName = QuotationStatus.APPROVED;

  protected readonly allowedTransitions: QuotationStatus[] = [
    QuotationStatus.UPDATED, // Solo para ajustes menores
  ];

  async validateTransition(context: QuotationStateContext): Promise<void> {
    await super.validateTransition(context);

    const { updateDto } = context;

    // Validaciones adicionales para estado aprobado
    if (updateDto.status === QuotationStatus.UPDATED) {
      // Solo permitir ciertos tipos de actualizaciones en estado aprobado
      const allowedFields = [
        'items',
        'taxStrategy',
        'globalTaxRate',
        'shippingCost',
        'globalDiscountPercentage',
        'additionalAgreements',
        'observations',
      ];

      const hasDisallowedFields = Object.keys(updateDto).some(
        (field) => !allowedFields.includes(field) && field !== 'status' && !field.startsWith('$'), // Operadores de MongoDB
      );

      if (hasDisallowedFields) {
        throw new HttpException(
          'Only minor updates allowed for approved quotations',
          HttpStatus.BAD_REQUEST,
        );
      }
    }
  }

  async handleTransition(context: QuotationStateContext): Promise<QuotationStateTransitionResult> {
    await this.validateTransition(context);

    const { updateDto } = context;
    const updatedData: QuotationUpdateData = { ...updateDto };

    // Para approved, solo permitir updates menores
    return this.createResult(updatedData, undefined, ['preorder-quoation-updated']);
  }
}
