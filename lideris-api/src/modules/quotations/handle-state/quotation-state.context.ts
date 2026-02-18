import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Quotation } from '@shared/schemas/quotation.schema';
import { UpdateQuotationDto } from '@shared/dtos/quotes/quotations.dto';
import { QuotationStatus } from '@shared/enum/quotations.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { JobsService } from '../../jobs/jobs.service';

import { QuotationStateFactory } from './quotation-state.factory';
import { QuotationStateContext as IQuotationStateContext } from './interfaces/quotation-state-handler.interface';

@Injectable()
export class QuotationStateContext {
  private readonly logger = new Logger(QuotationStateContext.name);

  constructor(
    @InjectModel(Quotation.name)
    private quotationModel: Model<Quotation>,
    private readonly stateFactory: QuotationStateFactory,
    private readonly jobsService: JobsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Procesa la actualización de una Quotation usando el patrón State
   */
  async processUpdate(
    id: string,
    updateDto: UpdateQuotationDto,
    userId: string,
  ): Promise<Quotation> {
    try {
      // 1. Obtener la quotation actual
      const quotation = await this.quotationModel
        .findById(id, {
          companyId: 1,
          status: 1,
          prePurchaseOrderId: 1,
          items: 1,
          deletedAt: 1,
        })
        .lean();

      if (!quotation) {
        throw new HttpException('Quotation not found', HttpStatus.NOT_FOUND);
      }

      // 2. Obtener el handler del estado actual
      const currentStateHandler = this.stateFactory.getStateHandler(quotation.status);

      // 3. Crear el contexto para la transición
      const context: IQuotationStateContext = {
        quotation: quotation as Quotation,
        userId,
        updateDto,
      };

      // 4. Procesar la transición de estado
      const result = await currentStateHandler.handleTransition(context);

      // 5. Aplicar los cambios en la base de datos
      const updatedQuotation = await this.quotationModel.findByIdAndUpdate(
        id,
        result.updatedData as any,
        { new: true },
      );

      // 6. Dispatch de jobs si es necesario
      if (result.shouldDispatchJob && result.jobType) {
        await this.dispatchJob(result.jobType, updatedQuotation._id);
      }

      // 7. Emitir eventos si es necesario
      if (result.shouldEmitEvents && result.events) {
        await this.emitEvents(result.events, updatedQuotation, userId);
      }

      return updatedQuotation;
    } catch (error) {
      this.logger.error(error);
      throw error instanceof HttpException
        ? error
        : new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Dispatch de jobs según el tipo
   */
  private async dispatchJob(jobType: string, quotationId: any): Promise<void> {
    await this.jobsService.dispatch(jobType as any, quotationId);
  }

  /**
   * Emitir eventos usando EventEmitter2
   */
  private async emitEvents(events: string[], quotation: Quotation, userId: string): Promise<void> {
    for (const event of events) {
      switch (event) {
        case 'quotation-approved':
          this.eventEmitter.emit('quotation-approved', quotation._id.toString(), userId);
          break;
        case 'quotation-rejected':
          this.eventEmitter.emit('quotation-rejected', quotation._id.toString(), userId);
          break;
        case 'quotation-expired':
          this.eventEmitter.emit('quotation-expired', quotation._id.toString());
          break;
        case 'preorder-quoation-updated':
          this.eventEmitter.emit('preorder-quoation-updated', quotation._id.toString(), userId);
          break;
        case 'preorder-quoation-updated-status':
          this.eventEmitter.emit(
            'preorder-quoation-updated-status',
            quotation._id.toString(),
            userId,
            quotation.status,
          );
          break;
        case 'pre-purchase-order-history':
          this.eventEmitter.emit('pre-purchase-order-history', {
            entityId: quotation.prePurchaseOrderId,
            entityType: 'PRE_PURCHASE_ORDER' as any,
            userId,
            type: 'EDITION' as any,
            status: 'SUCCESS' as any,
            event: 'QUOTATION_UPDATED',
          });
          break;
      }
    }
  }

  /**
   * Obtiene las transiciones permitidas desde el estado actual
   */
  getAllowedTransitions(currentStatus: QuotationStatus): QuotationStatus[] {
    const handler = this.stateFactory.getStateHandler(currentStatus);

    return handler.getAllowedTransitions();
  }

  /**
   * Valida si se puede transicionar del estado actual al nuevo estado
   */
  canTransition(currentStatus: QuotationStatus, newStatus: QuotationStatus): boolean {
    const handler = this.stateFactory.getStateHandler(currentStatus);

    return handler.canTransitionTo(newStatus);
  }
}
