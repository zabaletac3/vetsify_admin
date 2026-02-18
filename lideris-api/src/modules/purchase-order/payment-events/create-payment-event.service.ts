import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { ItemType } from '@shared/enum/quotations.enum';
import { BankingInfo } from 'src/modules/payment/schemas/banking-info.schema';
import { InjectQueue } from '@nestjs/bullmq';
import { PAYMENT_WITHHOLDINGS } from 'src/modules/payment/constants/payment-queue';
import { Queue } from 'bullmq';

import { PaymentRecords, PaymentDocument } from '../../payment/schemas/payment.schema';
import {
  PaymentStatus,
  PaymentEventType,
  PaymentMethodType,
  BeneficiaryType,
  IdentificationType,
  PaymentOriginType,
} from '../../payment/enums/payment.enum';
import { Beneficiary } from '../../payment/schemas/beneficiary.schema';

import { CreatePaymentEventDto } from './create-payment-event.dto';
import { PaymentEventStatus, PurchaseOrderPaymentStatus } from './payment-event.enum';
import { PurchaseOrderPaymentEvent } from './payment-event.schema';

const ALLOWED_PO_STATUSES = ['approved', 'delivered', 'partiallyReceived', 'received'];

@Injectable()
export class CreatePaymentEventService implements OnModuleInit {
  constructor(
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectQueue(PAYMENT_WITHHOLDINGS) private readonly paymentQueue: Queue,
  ) {}
  async onModuleInit() {
    await this.paymentQueue.add(
      PAYMENT_WITHHOLDINGS,
      {
        paymentId: '698e50fdd3cb771b93bced1f',
        userId: '690204271073943f38245870',
      },
      {
        jobId: 'withholding-698e50fdd3cb771b93bced1f',
        attempts: 3,
        backoff: 5000,
        removeOnComplete: true,
      },
    );
  }

  async execute(purchaseOrderId: string, dto: CreatePaymentEventDto, userId: Types.ObjectId) {
    const session = await this.purchaseOrderModel.startSession();

    session.startTransaction();

    try {
      const purchaseOrder = await this.getPurchaseOrder(purchaseOrderId, session);

      const validIfIsService = purchaseOrder.items.every((item) => item.type === ItemType.SERVICE);

      if (!validIfIsService) {
        throw new BadRequestException('PURCHASE_ORDER_NOT_SERVICE');
      }

      this.validatePurchaseOrderState(purchaseOrder);

      const validatedAmount = this.validateAmount(dto.amount, purchaseOrder);

      this.validateInvoice(dto.invoice, purchaseOrder.paymentEvents);
      this.validateDueDate(dto.dueDate, dto.invoice.invoiceDate);

      const eventNumber = this.generateEventNumber(purchaseOrder.paymentEvents);
      const eventId = new Types.ObjectId();

      const invoiceNumber = this.generateInvoiceNumber(purchaseOrder.paymentEvents);

      const event: PurchaseOrderPaymentEvent = {
        _id: eventId,
        eventNumber,
        amount: validatedAmount,
        dueDate: new Date(dto.dueDate),
        invoice: {
          invoiceNumber: invoiceNumber,
          invoiceDate: new Date(dto.invoice.invoiceDate),
          documentUrl: dto.invoice.documentUrl,
          documentName: dto.invoice.documentName,
          uploadedAt: new Date(),
          uploadedBy: userId,
        },
        paymentId: null,
        status: PaymentEventStatus.PENDING,
        createdBy: userId,
        createdAt: new Date(),
        notes: dto.notes,
      };

      await this.purchaseOrderModel.findByIdAndUpdate(
        purchaseOrderId,
        {
          $push: { paymentEvents: event },
        },
        { session },
      );

      const supplier = await this.getSupplier(purchaseOrder.selectedSupplierId, session);

      const payment = await this.createPaymentFromEvent(
        purchaseOrder,
        event,
        supplier,
        userId,
        session,
      );

      await this.purchaseOrderModel.findOneAndUpdate(
        {
          _id: purchaseOrderId,
          'paymentEvents._id': eventId,
        },
        {
          $set: {
            'paymentEvents.$.paymentId': payment._id,
            'paymentEvents.$.status': PaymentEventStatus.IN_PROCESS,
          },
        },
        { session },
      );

      await this.recalculatePaymentTotals(purchaseOrderId, session);

      await session.commitTransaction();

      //Send evento with paymentID
      await this.paymentQueue.add(
        PAYMENT_WITHHOLDINGS,
        {
          paymentId: payment._id,
          userId,
        },
        {
          attempts: 3,
          backoff: 5000,
          removeOnComplete: true,
        },
      );

      return 'EVENT_AND_PAYMENT_CREATED_SUCCESSFULLY';
    } catch (error) {
      await session.abortTransaction();
      throw new BadRequestException(error);
    } finally {
      session.endSession();
    }
  }

  private async getPurchaseOrder(id: string, session: ClientSession) {
    const purchaseOrder = await this.purchaseOrderModel.findById(
      id,
      {
        deliveryItems: 0,
        selectedDeliveryItems: 0,
        history: 0,
        receptionEvents: 0,
      },
      { session },
    );

    if (!purchaseOrder) {
      throw new NotFoundException('PURCHASE_ORDER_NOT_FOUND');
    }

    return purchaseOrder;
  }

  private async getSupplier(supplierId: Types.ObjectId, session: ClientSession) {
    const supplier = await this.supplierModel
      .findById(
        supplierId,
        {
          _id: 1,
          name: 1,
          typeIdentification: 1,
          identificationNumber: 1,
          contactInformation: 1,
          email: 1,
          contactPhone: 1,
          address: 1,
          city: 1,
          bankAccount: 1,
          bankNumber: 1,
          bankAccountType: 1,
          bankInformation: 1,
        },
        { session },
      )
      .lean();

    if (!supplier) {
      throw new NotFoundException('SUPPLIER_NOT_FOUND');
    }

    if (!supplier.bankAccount || !supplier.bankNumber || !supplier.bankAccountType) {
      throw new BadRequestException('SUPPLIER_NO_BANK_INFO');
    }

    return supplier;
  }

  private validatePurchaseOrderState(po: PurchaseOrderDocument) {
    if (po.status === 'cancelled') {
      throw new BadRequestException('PURCHASE_ORDER_CANCELLED');
    }

    if (po.status === 'rejected') {
      throw new BadRequestException('PURCHASE_ORDER_REJECTED');
    }

    if (!ALLOWED_PO_STATUSES.includes(po.status)) {
      throw new BadRequestException(
        `PURCHASE_ORDER_NOT_APPROVED: ACTUAL_STATE '${po.status}'. ` +
          `ALLOWED_STATES: [${ALLOWED_PO_STATUSES.join(', ')}]`,
      );
    }

    if (!po.selectedSupplierId) {
      throw new BadRequestException('PURCHASE_ORDER_NO_SUPPLIER');
    }

    if (po.paymentStatus === PurchaseOrderPaymentStatus.FULLY_PAID) {
      throw new BadRequestException('ORDER_ALREADY_FULLY_PAID');
    }
  }

  private validateAmount(amount: number, po: PurchaseOrderDocument): number {
    if (amount <= 0) {
      throw new BadRequestException('AMOUNT_MUST_BE_POSITIVE');
    }

    const orderTotal = po.summary?.total || po.totalAmount || 0;

    if (amount > orderTotal) {
      throw new BadRequestException(
        `AMOUNT_EXCEEDS_ORDER_TOTAL: AMOUNT (${amount}) EXCEEDS ORDER_TOTAL (${orderTotal})`,
      );
    }

    // Calculate totals
    const totalInEvents = this.calculateTotalInEvents(po.paymentEvents || []);
    const pendingPayment = orderTotal - totalInEvents;

    if (amount > pendingPayment) {
      throw new BadRequestException(
        `AMOUNT_EXCEEDS_PENDING_PAYMENT: AMOUNT (${amount}) EXCEEDS PENDING_PAYMENT (${pendingPayment}). ` +
          `TOTAL_ORDER: ${orderTotal}, IN_EVENTS: ${totalInEvents}`,
      );
    }

    // Tolerance for last payment (avoid orphan decimals)
    if (pendingPayment - amount < 0.01 && pendingPayment - amount > 0) {
      return pendingPayment; // Adjust to pending payment exact amount
    }

    return amount;
  }

  private validateInvoice(
    invoice: CreatePaymentEventDto['invoice'],
    existingEvents: PurchaseOrderPaymentEvent[],
  ) {
    if (!invoice) {
      throw new BadRequestException('INVOICE_REQUIRED');
    }

    if (!invoice.documentUrl?.trim()) {
      throw new BadRequestException('INVOICE_DOCUMENT_REQUIRED');
    }

    // Verify unique number
    // const exists = existingEvents?.some((e) => e.invoice.invoiceNumber === invoice.invoiceNumber);

    // if (exists) {
    //   throw new BadRequestException(
    //     `INVOICE_NUMBER_ALREADY_EXISTS: Invoice number '${invoice.invoiceNumber}' already exists in this order`,
    //   );
    // }

    // Invoice date cannot be in the future
    const invoiceDate = new Date(invoice.invoiceDate);
    const today = new Date();

    today.setHours(23, 59, 59, 999);

    if (invoiceDate > today) {
      throw new BadRequestException('INVOICE_DATE_CANNOT_BE_FUTURE');
    }
  }

  private validateDueDate(dueDate: string, invoiceDate: string) {
    if (!dueDate) {
      throw new BadRequestException('DUE_DATE_REQUIRED');
    }

    const due = new Date(dueDate);
    const invoice = new Date(invoiceDate);
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (due < invoice) {
      throw new BadRequestException(
        `DUE_DATE_BEFORE_INVOICE_DATE: due date (${dueDate}) cannot be before invoice date (${invoiceDate})`,
      );
    }

    if (due < today) {
      throw new BadRequestException(
        `DUE_DATE_CANNOT_BE_PAST: due date (${dueDate}) cannot be a past date`,
      );
    }
  }

  private calculateTotalPaid(events: PurchaseOrderPaymentEvent[]): number {
    return events
      .filter((e) => e.status === PaymentEventStatus.PAID)
      .reduce((sum, e) => sum + e.amount, 0);
  }

  private calculateTotalInEvents(events: PurchaseOrderPaymentEvent[]): number {
    // Sum of all events not cancelled
    return events
      .filter((e) => e.status !== PaymentEventStatus.CANCELLED)
      .reduce((sum, e) => sum + e.amount, 0);
  }

  private generateEventNumber(events: PurchaseOrderPaymentEvent[]): string {
    const count = (events?.length || 0) + 1;

    return `EV-${count.toString().padStart(3, '0')}`;
  }

  private generateInvoiceNumber(events: PurchaseOrderPaymentEvent[]): string {
    const count = (events?.length || 0) + 1;

    return `INV-${count.toString().padStart(3, '0')}`;
  }

  private async createPaymentFromEvent(
    purchaseOrder: PurchaseOrderDocument,
    event: PurchaseOrderPaymentEvent,
    supplier: any,
    userId: Types.ObjectId,
    session: ClientSession,
  ): Promise<PaymentDocument> {
    const suffix = event._id.toString().slice(-4).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();

    const serial = `EVT-${suffix}${random}`;

    const payment = new this.paymentModel({
      companyId: purchaseOrder.companyId,
      purchaseOrderId: purchaseOrder._id,
      supplierId: purchaseOrder.selectedSupplierId,
      paymentEventId: event._id,

      beneficiary: this.buildBeneficiary(supplier),

      totalInvoiceAmount: event.amount,
      approvedAmount: 0, // Not approved yet - requires approval flow
      pendingApprovalBalance: event.amount, // Full amount pending approval
      executedAmount: 0,
      pendingExecutionBalance: 0, // Nothing ready to execute until approved
      netPaymentAmount: event.amount,

      dueDate: event.dueDate,

      linkedInvoices: [
        {
          invoiceType: 'SupplierInvoice',
          invoiceNumber: event.invoice.invoiceNumber,
          issueDate: event.invoice.invoiceDate,
          dueDate: event.dueDate,
          totalAmount: event.amount,
          pendingBalance: event.amount,
          amountApplied: 0,
          remainingBalance: event.amount,
          isFullyPaid: false,
        },
      ],

      status: PaymentStatus.PENDING,

      internalClassification: {
        departmentId: purchaseOrder.responsibleDepartment,
        areaId: purchaseOrder.areaId,
      },

      paymentMethod: this.mapPaymentMethod(purchaseOrder.paymentMethod),
      paymentType: purchaseOrder.paymentType,
      creditDays: purchaseOrder.creditDays,
      paymentTerms: purchaseOrder.paymentTerms,
      currency: purchaseOrder.currency,

      bankingInfo: this.buildBankingInfo(supplier),

      createdBy: userId,

      history: [
        {
          eventType: PaymentEventType.CREATED,
          previousStatus: null,
          newStatus: PaymentStatus.PENDING,
          timestamp: new Date(),
          performedBy: userId,
          comments: `Creado desde evento ${event.eventNumber} de OC ${purchaseOrder.serial}`,
          metadata: {
            eventId: event._id,
            eventNumber: event.eventNumber,
            purchaseOrderSerial: purchaseOrder.serial,
          },
          serial: serial,
        },
      ],

      origin: {
        originType: PaymentOriginType.PURCHASE_ORDER,
        originId: purchaseOrder._id,
        originSerial: purchaseOrder.serial,
        documentUrl: event.invoice.documentUrl,
        documentName: event.invoice.documentName,
        originName: supplier.name,
        limitDate: event.dueDate,
        daysToLimit: 0,
      },
    });

    return payment.save({ session });
  }

  private buildBeneficiary(supplier: SupplierDocument): Beneficiary {
    const primaryContact = supplier.contactInformation?.find((c: any) => c.isPrimary);
    const firstContact = supplier.contactInformation?.[0];
    const contact = primaryContact || firstContact;

    const { primaryBankingInfo, bankingInfoAvailable } = this.buildBankingInfo(supplier);

    const record: Beneficiary = {
      type: BeneficiaryType.SUPPLIER,
      name: supplier.name,
      identificationType: this.mapIdentificationType(supplier.typeIdentification),
      identificationNumber: supplier.identificationNumber,
      referenceId: supplier._id,
      referenceModel: 'Supplier',
      email: contact?.email || supplier.email,
      phone: contact?.phone || supplier.contactPhone,
      address: contact?.address || supplier.address,
      city: contact?.city || supplier.city,
      bankingInfo: primaryBankingInfo,
      bankingInfoAvailable: bankingInfoAvailable,
      verificationDigit: supplier.verificationDigit || '0',
    };

    return record;
  }

  private buildBankingInfo(supplier: SupplierDocument) {
    const primaryBankingInfo: BankingInfo = {
      bankName: supplier.bankAccount,
      accountNumber: supplier.bankNumber,
      accountType: supplier.bankAccountType,
      accountHolder: supplier.name,
    };

    console.log('supplier', supplier.bankInformation);

    const bankingInfoAvailable: BankingInfo[] = [
      {
        bankName: supplier.bankAccount,
        accountNumber: supplier.bankNumber,
        accountType: supplier.bankAccountType,
        accountHolder: supplier.name,
      },
      ...(supplier.bankInformation ?? []).map((bank) => ({
        bankName: bank.bankAccount,
        accountNumber: bank.bankNumber,
        accountType: bank.bankAccountType,
        accountHolder: supplier.name,
      })),
    ];

    console.log({
      primaryBankingInfo,
      bankingInfoAvailable,
    });

    return { primaryBankingInfo, bankingInfoAvailable };
  }

  private mapIdentificationType(type?: string): IdentificationType {
    const mapping: Record<string, IdentificationType> = {
      NIT: IdentificationType.NIT,
      CC: IdentificationType.CC,
      CE: IdentificationType.CE,
      PASSPORT: IdentificationType.PASSPORT,
    };

    return mapping[type as string] || IdentificationType.NIT;
  }

  private mapPaymentMethod(method?: string): PaymentMethodType | undefined {
    if (!method) return undefined;

    const mapping: Record<string, PaymentMethodType> = {
      transfer: PaymentMethodType.TRANSFER,
      check: PaymentMethodType.CHECK,
      deposit: PaymentMethodType.DEPOSIT,
      pse: PaymentMethodType.PSE,
      card: PaymentMethodType.CARD,
      cash: PaymentMethodType.CASH,
      credit: PaymentMethodType.TRANSFER, // credit -> transfer by default
      debit: PaymentMethodType.TRANSFER, // debit -> transfer by default
      applied_advance: PaymentMethodType.APPLIED_ADVANCE,
    };

    return mapping[method.toLowerCase()] || PaymentMethodType.TRANSFER;
  }

  private async recalculatePaymentTotals(
    purchaseOrderId: string,
    session: ClientSession,
  ): Promise<PurchaseOrderDocument> {
    const po = await this.purchaseOrderModel.findById(purchaseOrderId, {}, { session });

    if (!po) return null;

    const orderTotal = po.summary?.total || po.totalAmount || 0;
    const totalPaid = this.calculateTotalPaid(po.paymentEvents || []);
    const totalInEvents = this.calculateTotalInEvents(po.paymentEvents || []);
    const pendingPayment = orderTotal - totalInEvents;

    let paymentStatus: PurchaseOrderPaymentStatus;

    if (totalPaid >= orderTotal) {
      paymentStatus = PurchaseOrderPaymentStatus.FULLY_PAID;
    } else if (totalPaid > 0) {
      paymentStatus = PurchaseOrderPaymentStatus.PARTIALLY_PAID;
    } else {
      paymentStatus = PurchaseOrderPaymentStatus.UNPAID;
    }

    return this.purchaseOrderModel.findByIdAndUpdate(
      purchaseOrderId,
      {
        $set: {
          totalPaid,
          pendingPayment,
          paymentStatus,
        },
      },
      { new: true, session },
    );
  }
}
