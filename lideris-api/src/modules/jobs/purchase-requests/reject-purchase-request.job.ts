import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentName, ParentScope } from '@shared/enum/position.enum';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { Job } from 'bullmq';
import { Model } from 'mongoose';
import { UsersService } from 'src/modules/users/users.service';

import { RejectPurchaseRequestNotification } from './reject-purchase-request.notification';

@Injectable()
export class RejectPurchaseRequestJob {
  private readonly logger = new Logger(RejectPurchaseRequestJob.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequestDocument>,
    private readonly usersService: UsersService,
    private readonly rejectPurchaseRequestNotification: RejectPurchaseRequestNotification,
  ) {}

  async execute(job: Job) {
    try {
      this.logger.log(`☑️ Rejecting purchase request ${job.data}`);

      const purchaseRequestId = job.data;

      type PurchaseRequestLean = PurchaseRequestDocument & {
        rejectedBy: {
          fullName: string;
        };
      };

      const purchaseRequest = await this.purchaseRequestModel
        .findById(purchaseRequestId, {
          _id: 1,
          serial: 1,
          rejectionReason: 1,
          createdAt: 1,
          companyId: 1,
          department: 1,
          requestBy: 1,
          rejectedBy: 1,
        })
        .populate({
          path: 'rejectedBy',
          model: 'User',
          options: {
            projection: {
              fullName: 1,
            },
          },
        })
        .lean<PurchaseRequestLean>();

      if (!purchaseRequest) {
        throw new Error('Purchase request not found');
      }

      const usersFilters: PositionScopeFilterDto = {
        companyId: purchaseRequest.companyId._id.toString(),
        departmentId: purchaseRequest.department._id.toString(),
        positionScopeFilter: [
          { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.ALL },
          { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.COMPANY },
          { parentName: ParentName.PURCHASE_REQUESTS, scope: ParentScope.DEPARTMENT },
        ],
      };

      const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

      console.log('usersToNotify', usersToNotify);

      await this.rejectPurchaseRequestNotification.execute(
        purchaseRequest,
        usersToNotify,
        purchaseRequest.rejectedBy?.fullName,
      );

      this.logger.log(
        `☑️ Notification purchase request rejected sent successfully: ${purchaseRequestId}`,
      );
    } catch (error) {
      this.logger.error(error);
      throw error;
    }
  }
}
