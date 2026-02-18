import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentName, ParentScope } from '@shared/enum/position.enum';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Job } from 'bullmq';
import { Model } from 'mongoose';
import { UsersService } from 'src/modules/users/users.service';

import { CorrectionPurchaseRequestNotification } from './correction-purchase-request.notification';

@Injectable()
export class CorrectionPurchaseRequestJob {
  private readonly logger = new Logger(CorrectionPurchaseRequestJob.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequestDocument>,
    private readonly correctionPurchaseRequestNotification: CorrectionPurchaseRequestNotification,
    private readonly usersService: UsersService,
  ) {}

  async execute(job: Job) {
    try {
      this.logger.log(`☑️ Correcting purchase request ${job.data}`);

      const purchaseRequestId = job.data;

      const purchaseRequest = await this.purchaseRequestModel.findById(purchaseRequestId, {
        _id: 1,
        serial: 1,
        rejectionReason: 1,
        createdAt: 1,
        companyId: 1,
        department: 1,
        requestBy: 1,
        returnedToCorrectionBy: 1,
      });

      if (!purchaseRequest) {
        throw new Error('Purchase request not found');
      }

      const usersFilters: PositionScopeFilterDto = {
        companyId: purchaseRequest.companyId._id.toString(),
        departmentId: purchaseRequest.department._id.toString(),
        positionScopeFilter: [
          { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.DEPARTMENT },
        ],
      };

      const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

      usersToNotify.push(purchaseRequest.returnedToCorrectionBy);

      const userResponsible = await this.usersService.findUserById(
        purchaseRequest.returnedToCorrectionBy._id.toString(),
      );

      await this.correctionPurchaseRequestNotification.execute(
        purchaseRequest,
        usersToNotify,
        userResponsible?.fullName,
      );

      this.logger.log(
        `☑️ Notification purchase request corrected sent successfully: ${purchaseRequestId}`,
      );
    } catch (error) {
      this.logger.error(error);
      throw error;
    }
  }
}
