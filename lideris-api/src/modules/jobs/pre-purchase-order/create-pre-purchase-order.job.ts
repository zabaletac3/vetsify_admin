import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import {
  ItemPurchase,
  PurchaseRequest,
  PurchaseRequestDocument,
} from '@shared/schemas/purchase-request.schema';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { ParentName, ParentScope } from '@shared/enum/position.enum';
import { UsersService } from 'src/modules/users/users.service';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { JobType } from '@shared/constants/queue.constants';
import { HistoryEntityType, HistoryStatus, HistoryType } from '@shared/enum/generic.enum';

import { JobsService } from '../jobs.service';

import { PrePurchaseOrderCreatedNotification } from './pre-purchase-order-created.notification';

export class CreatePrePurchaseOrderJob {
  private readonly logger = new Logger(CreatePrePurchaseOrderJob.name);

  constructor(
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequestDocument>,
    private readonly usersService: UsersService,
    private readonly prePurchaseOrderCreatedNotification: PrePurchaseOrderCreatedNotification,
    private readonly jobsService: JobsService,
  ) {}

  async execute(job: Job) {
    const { purchaseRequestId, status, userId } = job.data;

    try {
      const purchaseRequest = await this.findPurchaseRequest(purchaseRequestId);

      // Si el item tiene la cantidad en cero no se debe agregar al itemsToSave
      const itemsToSave = purchaseRequest.items
        .filter((item: ItemPurchase) => item.quantity > 0)
        .map(
          (item: ItemPurchase): ItemPurchase => ({
            ...item,
            quantityApproved: 0,
            pendingApproval: item.quantity,
            purchaseOrderIds: [],
          }),
        );

      // TODO: FALTA EMITIR LA NOTIFICACION A QUIEN SERA EL RESPONSABLE
      const prePurchaseOrder = await this.prePurchaseOrderModel.create({
        purchaseRequestId: purchaseRequest._id,
        companyId: purchaseRequest.companyId,
        areaId: purchaseRequest.area,
        departmentId: purchaseRequest.department,
        title: purchaseRequest.title,
        description: purchaseRequest.description,
        items: itemsToSave,
        //TODO: Falta definir quien ser el responsable, quien aprueba o quien solicita
        userResponsibleId: purchaseRequest.requestBy?._id.toString(),
        priority: purchaseRequest.priority,
        approvalsBy: purchaseRequest.approvedBy,
        requestBy: purchaseRequest.requestBy,
        evidences: purchaseRequest.evidences,
        hasContract: purchaseRequest.hasContract,
        isContractExtension: purchaseRequest.isContractExtension,
        contract: purchaseRequest.contract,
        previousPurchaseOrderId: purchaseRequest.previousPurchaseOrderId,
      });

      const usersFilters: PositionScopeFilterDto = {
        companyId: purchaseRequest.companyId._id.toString(),
        departmentId: purchaseRequest.department._id.toString(),
        // areaId: purchaseRequest.area._id.toString(),
        positionScopeFilter: [
          { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.ALL },
          { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.COMPANY },
          { parentName: ParentName.PRE_PURCHASE_ORDERS, scope: ParentScope.DEPARTMENT },
        ],
      };
      const usersToNotify = await this.usersService.getUsersToNotify(usersFilters);

      const userResponsible = await this.usersService.findUserById(
        purchaseRequest.approvedBy._id.toString(),
      );

      await this.prePurchaseOrderCreatedNotification.execute(
        prePurchaseOrder,
        usersToNotify,
        userResponsible,
      );

      //   await this.purchaseRequestModel.findByIdAndUpdate(purchaseRequestId, {
      //     orderCreated: true,
      //   });

      this.logger.log('Dispatching PRE_PURCHASE_ORDER_HISTORY job...');
      await this.jobsService.dispatch(JobType.PRE_PURCHASE_ORDER_HISTORY, {
        entityId: prePurchaseOrder._id.toString(),
        entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
        userId: prePurchaseOrder.userResponsibleId,
        type: HistoryType.NEW,
        status: HistoryStatus.SUCCESS,
        event: 'Pre purchase order created',
      });

      this.logger.log(`Pre purchase order created for purchase request ${purchaseRequestId}`);
    } catch (error) {
      console.error(error);
      this.logger.error(error);
    }
  }

  async findPurchaseRequest(id: string) {
    const purchaseRequest = await this.purchaseRequestModel
      .findById(id, {
        _id: 1,
        companyId: 1,
        area: 1,
        department: 1,
        title: 1,
        description: 1,
        items: 1,
        requestBy: 1,
        priority: 1,
        approvedBy: 1,
        evidences: 1,
        orderCreated: 1,
        hasContract: 1,
        isContractExtension: 1,
        contract: 1,
        previousPurchaseOrderId: 1,
      })
      .populate({
        path: 'approvedBy',
        options: { lean: true, projection: { username: 1, _id: 1 } },
      });

    if (!purchaseRequest) {
      this.logger.error('Purchase request not found');

      return;
    }

    if (purchaseRequest.orderCreated) {
      this.logger.error('Purchase request already has an pre order');

      return;
    }

    return purchaseRequest;
  }
}
