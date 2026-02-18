import { Logger } from '@nestjs/common';
import { Model } from 'mongoose';
import { Types } from 'mongoose';
import { DateTime } from 'luxon';
import { ReportService } from '@shared/services/report.service';
import {
  PurchaseOrder,
  PurchaseOrderDocument,
  PurchaseOrderType,
} from '@shared/schemas/purchase-order.schema';
import { PurchaseOrderPdfData } from '@shared/interfaces/interface-schemas/purchase-order-report.interface';
import { PurchaseOrderReport } from '@shared/interfaces/interface-schemas/purchase-order-populate.interface';
import { InjectModel } from '@nestjs/mongoose';

export class GeneratePurchaseOrderPdf {
  private readonly logger = new Logger(GeneratePurchaseOrderPdf.name);

  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    private readonly reportService: ReportService,
  ) {}

  async generatePdf(purchaseOrderId: Types.ObjectId) {
    const dataForPdf = await this.fillPurchaseOrderInfo(purchaseOrderId);

    const buffer = await this.reportService.generatePdf(dataForPdf);

    this.logger.log(`☑️ Purchase order pdf generated: ${purchaseOrderId}`);

    return buffer;
  }

  private async fillPurchaseOrderInfo(
    purchaseOrderId: Types.ObjectId,
  ): Promise<PurchaseOrderPdfData> {
    try {
      const purchaseOrder = await this.purchaseOrderModel
        .findById(purchaseOrderId)
        .populate([
          {
            path: 'selectedSupplierId',
            model: 'Supplier',
            options: {
              lean: true,
              projection: { name: 1, address: 1, contactInformation: 1, identificationNumber: 1 },
            },
          },
          {
            path: 'companyId',
            model: 'Company',
            options: {
              lean: true,
              projection: {
                name: 1,
                address: 1,
                nit: 1,
                logo: 1,
                secondaryLogo: 1,
                city: 1,
                phone: 1,
              },
            },
          },
          {
            path: 'quotationId',
            model: 'Quotation',
            options: {
              lean: true,
              projection: { summary: 1 },
            },
          },
          {
            path: 'items.itemId',
          },
        ])
        .lean<PurchaseOrderReport>();

      const dataForPdf: PurchaseOrderPdfData = {
        company: {
          name: purchaseOrder.companyId.name.toUpperCase(),
          address: purchaseOrder.companyId.address,
          phone: purchaseOrder.companyId.phone,
          nit: purchaseOrder.companyId.nit,
          city: purchaseOrder.companyId?.city?.toUpperCase(),
          logoUrl: purchaseOrder.companyId.secondaryLogo,
        },
        metadata: {
          documentCode: 'FCP-007',
          version: '3',
          issueDate: purchaseOrder.orderDate
            ? DateTime.fromJSDate(new Date(purchaseOrder.orderDate)).toFormat('dd/MM/yyyy')
            : DateTime.fromJSDate(new Date()).toFormat('dd/MM/yyyy'),
          orderNumber: purchaseOrder.serial,
          currentPage: 1,
          totalPages: 1,
          documentTitle: 'ORDEN DE COMPRA ORIGINAL',
        },
        // For consolidated orders, use snapshot data instead of populated supplier
        supplier: this.getSupplierData(purchaseOrder),
        items: purchaseOrder.items.map((item: any) => ({
          itemCode: item?.itemId?._id.toString().slice(0, 4).toUpperCase(),
          description: item.name,
          unit: item.quantity,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxRate,
          discount: 0,
          subtotal: item.unitPrice * item.quantity,
          totalWithTax: item.unitPrice * item.quantity * (1 + item.taxRate / 100),
        })),
        paymentConditions: {
          paymentTerms: purchaseOrder.paymentTerms,
          additionalDays: '0',
          deliveryDate: DateTime.fromJSDate(purchaseOrder?.estimatedDelivery).toFormat(
            'dd/MM/yyyy',
          ),
          deliveryCity: this.getSupplierData(purchaseOrder).city,
          deliveryAddress: this.getSupplierData(purchaseOrder).address,
          observations: purchaseOrder?.additionalObservations,
          accountingCode: purchaseOrder.serial,
        },
        summary: {
          subtotal: purchaseOrder.summary.subtotal,
          discount: purchaseOrder.summary.totalDiscount,
          taxExemptAmount: purchaseOrder.summary.taxExemptAmount,
          taxableBase: purchaseOrder.summary.taxableBase,
          taxPercentage: purchaseOrder.summary.taxRate,
          taxAmount: purchaseOrder.summary.taxAmount,
          shippingCost: purchaseOrder.summary.shippingCost,
          total: purchaseOrder.summary.total,
        },
        signatures: {
          preparedByName: 'CHACON. I, LESDYS RASHELLE',
          preparedByLabel: 'Elaborado por',
          approvedByName: '',
          approvedByLabel: 'Aprobado Por',
        },
        footer: {
          legalText:
            'LAS ESPECIFICACIONES DE LA MERCANCIA ANOTADAS EN ESTA ORDEN, DEBERAN SER IGUALES A LOS SUMINISTRADO Y COINCIDIR CON LA FACTURA. FAVOR ANOTAR EL NUMERO ' +
            'DE ESTA ORDEN EN LAS FACTURAS, PLANILLAS, REMISIONES Y DEMAS DOCUMENTOS. LAS COMPRAS QUE SE EFECTUEN CON LA PRESENTE ORDEN SERAN PAGADAS CON EL ' +
            'VALOR NETO, DESCUENTOS E IMPUESTOS QUE EN ELLA APAREZCAN. PASADAS LAS FECHAS DE ENTREGA ESTIPULADAS EN LA MISMA, NOS RESERVAREMOS EL DERECHO DE ' +
            'RECIBIR LA MERCANCIA. DE NO ESTAR DE ACUERDO CON ESTA ORDEN FAVOR NO ACEPTARLA.',
          dateLocale: 'es-CO',
          includeGenerationDate: true,
        },
      };

      return dataForPdf;
    } catch (error) {
      this.logger.error('Error filling purchase order info:', error);
    }
  }

  /**
   * Returns supplier data from snapshot for consolidated orders
   * or from populated reference for standard orders
   */
  private getSupplierData(purchaseOrder: any) {
    const isConsolidated = purchaseOrder.orderType === PurchaseOrderType.CONSOLIDATED;

    if (isConsolidated && purchaseOrder.supplierSnapshot) {
      const snapshot = purchaseOrder.supplierSnapshot;

      return {
        nit: snapshot.identificationNumber || snapshot.nit || '',
        supplierName: snapshot.name || '',
        contactPerson: snapshot.contactPerson || '',
        address: snapshot.address || '',
        phone: snapshot.phone || '',
        city: snapshot.city || '',
        requestingArea: snapshot.contactPerson || '',
        cityDateTime: snapshot.city || '',
      };
    }

    // Standard order - use populated supplier
    const supplier = purchaseOrder.selectedSupplierId;
    const contact = supplier?.contactInformation?.[0];

    return {
      nit: supplier?.identificationNumber || '',
      supplierName: supplier?.name || '',
      contactPerson: contact?.area || '',
      address: contact?.address || '',
      phone: contact?.phone || '',
      city: contact?.city || '',
      requestingArea: contact?.area || '',
      cityDateTime: contact?.city || '',
    };
  }
}
