import * as path from 'path';

import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Company } from '@shared/schemas/company.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { User } from '@shared/schemas/user.schema';
import { renderTemplate } from '@shared/utils/handlebars-render';
import { InjectModel } from '@nestjs/mongoose';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import { Model, Types } from 'mongoose';
import { ReportService } from '@shared/services/report.service';
import { ResendProvider } from '@shared/providers/resend.provider';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';

import { PurchaseOrderEvents, PurchaseOrderLean } from './purchase-order.events';

@Injectable()
export class PurchaseOrderCreatedEvent {
  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<QuotationDocument>,
    private readonly purchaseOrderEvents: PurchaseOrderEvents,
    private readonly reportService: ReportService,
    private readonly resendProvider: ResendProvider,
  ) {}

  @OnEvent('purchase-order.created')
  async handlePurchaseOrderCreated(purchaseOrderId: string) {
    console.log('Purchase order created', purchaseOrderId);

    const purchaseOrderSaved = await this.purchaseOrderModel
      .findById(purchaseOrderId)
      .populate({
        path: 'companyId',
        model: Company.name,
        select: 'logo name email address secondaryLogo',
      })
      .populate({
        path: 'selectedSupplierId',
        model: Supplier.name,
        select: 'name email',
      })
      .populate({
        path: 'requestBy',
        model: User.name,
        select: 'fullName email',
      })
      .lean<PurchaseOrderLean>();

    const dataForPdf = await this.purchaseOrderEvents.fillPurchaseOrderInfo(
      new Types.ObjectId(purchaseOrderSaved._id),
    );

    const buffer = await this.reportService.generatePdf(dataForPdf);

    const templatePath = path.join(
      process.cwd(),
      'src',
      'shared',
      'templates',
      'purchase-order-approved.hbs',
    );

    this.resendProvider.sendGenericEmail({
      email: purchaseOrderSaved.selectedSupplierId.email,
      html: await renderTemplate(templatePath, {
        companyLogoUrl: purchaseOrderSaved.companyId.logo,
        secondaryLogoUrl:
          purchaseOrderSaved.companyId.secondaryLogo || purchaseOrderSaved.companyId.logo,
        serial: purchaseOrderSaved.serial,
        emissionDate: purchaseOrderSaved.orderDate.toLocaleDateString(),
        companyName: purchaseOrderSaved.companyId.name,
        companyEmail: purchaseOrderSaved.companyId.email,
        companyAddress: purchaseOrderSaved.companyId.address,
        supplierName: purchaseOrderSaved.selectedSupplierId.name,
      }),
      subject: 'Solicitud de compra aprobada',
      attachments: [
        {
          filename: `purchase-order-${purchaseOrderSaved.serial}.pdf`,
          content: buffer,
        },
      ],
    });

    if (purchaseOrderSaved.status === PurchaseOrderStatus.approved) {
      const itemsApproved = purchaseOrderSaved.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        purchaseOrderId: new Types.ObjectId(purchaseOrderSaved._id),
      }));

      console.log({ itemsApproved });

      await this.purchaseOrderEvents.registerApprovedItems(
        new Types.ObjectId(purchaseOrderSaved._id),
        itemsApproved,
      );
    }
  }
}
