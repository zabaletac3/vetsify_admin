import { HttpException, HttpStatus } from '@nestjs/common';
import { Types } from 'mongoose';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { UpdatePurchaseRequestDto } from '@shared/dtos/purchase-request/update-purchase-request.dto';
import { JobType } from '@shared/constants/queue.constants';

import {
  IStateHandler,
  StateContext,
  StateTransitionResult,
} from '../interfaces/state-handler.interface';

export abstract class BaseState implements IStateHandler {
  abstract readonly stateName: PurchaseRequestStatus;
  protected abstract readonly allowedTransitions: PurchaseRequestStatus[];

  getAllowedTransitions(): PurchaseRequestStatus[] {
    return this.allowedTransitions;
  }

  canTransitionTo(newStatus: PurchaseRequestStatus): boolean {
    return this.allowedTransitions.includes(newStatus);
  }

  async validateTransition(context: StateContext): Promise<void> {
    const { purchaseRequest, updateDto } = context;

    // Validación común: no permitir cambios si ya tiene preorder
    if (purchaseRequest.orderCreated === true) {
      throw new HttpException('Purchase request already has a preorder', HttpStatus.BAD_REQUEST);
    }

    // Validar que el nuevo estado sea permitido
    if (updateDto.status && !this.canTransitionTo(updateDto.status)) {
      throw new HttpException(
        `Cannot transition from '${this.stateName}' to '${updateDto.status}'`,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  abstract handleTransition(context: StateContext): Promise<StateTransitionResult>;

  /**
   * Método helper para crear el resultado de transición
   */
  protected createResult(
    updatedData: Partial<UpdatePurchaseRequestDto>,
    jobType?: string,
  ): StateTransitionResult {
    return {
      success: true,
      updatedData,
      shouldDispatchJob: !!jobType,
      jobType,
    };
  }

  /**
   * Maneja la transición hacia el estado "approved".
   * Valida que existan items pendientes y registra quién aprobó.
   */
  protected async handleApproval(context: StateContext): Promise<StateTransitionResult> {
    const { purchaseRequest, updateDto, userId } = context;

    const pendingItems = purchaseRequest.items?.filter((item) => item.quantity > 0) || [];

    if (pendingItems.length === 0) {
      throw new HttpException('ALL_ITEMS_ARE_STOCKED', HttpStatus.BAD_REQUEST);
    }

    const updatedData = {
      ...updateDto,
      approvedBy: new Types.ObjectId(userId),
    };

    return this.createResult(updatedData, JobType.PURCHASE_REQUEST_APPROVED);
  }
}
