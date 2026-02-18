import * as path from 'path';

import { Logger } from '@nestjs/common';
import { Model } from 'mongoose';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import { PurchaseOrderLean } from 'src/modules/events/purchase-order.events';
import { renderTemplate } from '@shared/utils/handlebars-render';
import { ResendProvider } from '@shared/providers/resend.provider';
import { InjectModel } from '@nestjs/mongoose';

export class SendPurchaseOrderEmailToSupplier {
  private readonly logger = new Logger(SendPurchaseOrderEmailToSupplier.name);

  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    private readonly resendProvider: ResendProvider,
  ) {}

  async sendEmail(purchaseOrderId: string, buffer: Buffer) {
    const purchaseOrder = await this.purchaseOrderModel
      .findById(purchaseOrderId)
      .populate({
        path: 'companyId',
        model: 'Company',
        options: {
          lean: true,
          projection: { logo: 1, name: 1, email: 1, address: 1, secondaryLogo: 1 },
        },
      })
      .populate({
        path: 'selectedSupplierId',
        model: 'Supplier',
        options: {
          lean: true,
          projection: { name: 1, _id: 1, contactInformation: 1 },
        },
      })
      .populate({
        path: 'requestBy',
        model: 'User',
        options: {
          lean: true,
          projection: { fullName: 1, _id: 1, email: 1 },
        },
      })
      .lean<PurchaseOrderLean>();

    const templatePath = path.join(
      process.cwd(),
      'src',
      'shared',
      'templates',
      'purchase-order-approved.hbs',
    );

    if (
      !Array.isArray(purchaseOrder.selectedSupplierId.contactInformation) ||
      purchaseOrder.selectedSupplierId.contactInformation.length === 0 ||
      !purchaseOrder.selectedSupplierId.contactInformation[0]?.email
    ) {
      this.logger.error('Supplier contact information is missing');

      return;
    }

    this.resendProvider.sendGenericEmail({
      email:
        purchaseOrder.selectedSupplierId.contactInformation[0].email ||
        purchaseOrder.selectedSupplierId.email,
      html: await renderTemplate(templatePath, {
        companyLogoUrl: purchaseOrder.companyId.logo,
        secondaryLogoUrl: purchaseOrder.companyId.secondaryLogo || purchaseOrder.companyId.logo,
        serial: purchaseOrder.serial,
        emissionDate: purchaseOrder.orderDate.toLocaleDateString(),
        companyName: purchaseOrder.companyId.name,
        companyEmail: purchaseOrder.companyId.email,
        companyAddress: purchaseOrder.companyId.address,
        supplierName: purchaseOrder.selectedSupplierId.name,
      }),
      subject: 'Solicitud de compra aprobada',
      attachments: [
        {
          filename: `purchase-order-${purchaseOrder.serial}.pdf`,
          content: buffer,
        },
      ],
    });

    this.logger.log(`☑️ Purchase order email sent to supplier: ${purchaseOrderId}`);
  }
}
