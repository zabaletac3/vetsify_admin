import { Controller, Get, Res, Version } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ReportService } from '@shared/services/report.service';
import { PurchaseOrderPdfData } from '@shared/interfaces/interface-schemas/purchase-order-report.interface';
import { Response } from 'express';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Types } from 'mongoose';

import { PurchaseOrderEvents } from '../events/purchase-order.events';

@ApiTags('purchase-order')
@Controller('purchase-order')
export class ReportController {
  constructor(
    private readonly reportService: ReportService,
    private readonly eventEmitter: EventEmitter2,
    private readonly purchaseOrderEvents: PurchaseOrderEvents,
  ) {}

  @Version('1')
  @Get(':id/report')
  async getPurchaseOrderReport(/* @Param('id') id: string */ @Res() res: Response) {
    // this.eventEmitter.emit('report', new Types.ObjectId('68f2b77b7a2510463582818b'));

    // TODO: Implementar mapper en Fase 5 para obtener datos reales de la BD
    // Por ahora, usar datos de ejemplo para testing
    const mockData: PurchaseOrderPdfData = {
      company: {
        name: 'CLINICA REINA CATALINA S.A.S',
        address: 'CALLE 82 No. 47 - 12',
        phone: '3319535-3670600',
        nit: '800179966-0',
        city: 'BARRANQUILLA-COLOMBIA',
        logoUrl:
          'https://lideris.s3.us-east-1.amazonaws.com/users/6773006875657d822d01394a/profile-pictures/1760646106938-Crown-CRC.png',
      },
      metadata: {
        documentCode: 'FCP-007',
        version: '3',
        issueDate: '11/03/2025',
        orderNumber: '89398',
        currentPage: 1,
        totalPages: 1,
        documentTitle: 'ORDEN DE COMPRA ORIGINAL',
      },
      supplier: {
        nit: '800148027-7',
        supplierName: 'FERRETERIA EL GALLO DE ORO LTDA',
        contactPerson: '',
        address: 'CARRERA 43 No. 82 91',
        phone: '3595919 - 3592326',
        city: 'BARRANQUILLA',
        requestingArea: 'Administrativa',
        cityDateTime: 'BARRANQUILLA-COLOMBIA 10/02/2025 8:22AM',
      },
      items: [
        {
          itemCode: 'F39784HSF',
          description: 'ESCALERA TIPO TIJERA DE 7',
          unit: 'UNIDAD',
          quantity: 2,
          unitPrice: 407393.0,
          taxRate: 19,
          discount: 0.0,
          subtotal: 814786.0,
          totalWithTax: 969595.0,
        },
        {
          itemCode: 'F39784HSF',
          description: 'FLETE',
          unit: 'UNIDAD',
          quantity: 1,
          unitPrice: 15000.0,
          taxRate: 0,
          discount: 0.0,
          subtotal: 15000.0,
          totalWithTax: 15000.0,
        },
        {
          itemCode: 'F39784HSF',
          description: 'FLETE',
          unit: 'UNIDAD',
          quantity: 1,
          unitPrice: 15000.0,
          taxRate: 0,
          discount: 0.0,
          subtotal: 15000.0,
          totalWithTax: 15000.0,
        },
        {
          itemCode: 'F39784HSF',
          description: 'FLETE',
          unit: 'UNIDAD',
          quantity: 1,
          unitPrice: 15000.0,
          taxRate: 0,
          discount: 0.0,
          subtotal: 15000.0,
          totalWithTax: 15000.0,
        },
      ],
      paymentConditions: {
        paymentTerms: '60 días',
        additionalDays: '0',
        deliveryDate: '10/02/2025',
        deliveryCity: 'BARRANQUILLA - COLOMBIA',
        deliveryAddress: 'CALLE 82 No 47 - 12',
        observations: 'SE REALIZA COMPRA DE ESCALERAS PARA ACTIVIDADES DE INSTALACION',
        accountingCode: '99 - CONSTRUCCIÓN TORRE D',
      },
      summary: {
        subtotal: 829786.0,
        discount: 0.0,
        taxExemptAmount: 15000.0,
        taxableBase: 814786.0,
        taxPercentage: 19,
        taxAmount: 154809.34,
        total: 984595.34,
        shippingCost: 15000.0,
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

    const data = await this.purchaseOrderEvents.fillPurchaseOrderInfo(
      new Types.ObjectId('68f7a11882ba82578fba6a7c'),
    );

    const buffer = await this.reportService.generatePdf(data);

    console.log('buffer', buffer);
    console.log('buffer length', buffer.length);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="report.pdf"',
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
