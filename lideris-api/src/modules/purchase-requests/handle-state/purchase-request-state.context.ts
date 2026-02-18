import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { UpdatePurchaseRequestDto } from '@shared/dtos/purchase-request/update-purchase-request.dto';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { JobType } from '@shared/constants/queue.constants';

import { JobsService } from '../../jobs/jobs.service';

import { PurchaseRequestStateFactory } from './state.factory';
import { StateContext } from './interfaces/state-handler.interface';

@Injectable()
export class PurchaseRequestStateContext {
  private readonly logger = new Logger(PurchaseRequestStateContext.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequest>,
    private readonly stateFactory: PurchaseRequestStateFactory,
    private readonly jobsService: JobsService,
  ) {}

  async processUpdate(
    id: string,
    updateDto: UpdatePurchaseRequestDto,
    userId: string,
  ): Promise<PurchaseRequest> {
    try {
      const purchaseRequest = await this.purchaseRequestModel
        .findById(id, { companyId: 1, status: 1, orderCreated: 1, stockedBy: 1, items: 1 })
        .lean();

      if (!purchaseRequest) {
        throw new HttpException('PURCHASE_REQUEST_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      const currentStateHandler = this.stateFactory.getStateHandler(purchaseRequest.status);

      const context: StateContext = {
        purchaseRequest: purchaseRequest as PurchaseRequest,
        userId,
        updateDto,
      };

      const result = await currentStateHandler.handleTransition(context);

      const updatedPurchaseRequest = await this.purchaseRequestModel.findByIdAndUpdate(
        id,
        result.updatedData,
        { new: true },
      );

      if (result.shouldDispatchJob && result.jobType) {
        await this.dispatchJob(result.jobType, updatedPurchaseRequest._id);
      }

      return updatedPurchaseRequest;
    } catch (error) {
      this.logger.error(error);
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private async dispatchJob(jobType: string, purchaseRequestId: any): Promise<void> {
    await this.jobsService.dispatch(jobType as JobType, purchaseRequestId);
  }

  /**
   * Get allowed transitions
   */
  getAllowedTransitions(currentStatus: PurchaseRequestStatus): PurchaseRequestStatus[] {
    const handler = this.stateFactory.getStateHandler(currentStatus);

    return handler.getAllowedTransitions();
  }
}
