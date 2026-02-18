import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { PaymentType as QuotationPaymentType } from '@shared/enum/quotations.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';

import { CreatePurchasePaymentDto } from '../dto/payments.dto';
import {
  BeneficiaryType,
  ExpenseType,
  IdentificationType,
  PaymentType,
} from '../enums/payment.enum';
import { Beneficiary } from '../schemas/beneficiary.schema';
import { LinkedInvoice } from '../schemas/link-invoice.schema';
import { PaymentRecords, PaymentDocument } from '../schemas/payment.schema';
import { BankingInfo } from '../schemas/banking-info.schema';

// Proyección para PurchaseOrder - solo campos necesarios
const PURCHASE_ORDER_PROJECTION = {
  _id: 1,
  serial: 1,
  companyId: 1,
  selectedSupplierId: 1,
  totalAmount: 1,
  'summary.total': 1,
  paymentType: 1,
  creditDays: 1,
  paymentTerms: 1,
  currency: 1,
  responsibleDepartment: 1,
  areaId: 1,
  orderDate: 1,
  createdAt: 1,
  paymentDate: 1,
} as const;

// Proyección para Supplier - solo campos necesarios
const SUPPLIER_PROJECTION = {
  _id: 1,
  companyId: 1,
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
} as const;

@Injectable()
export class CreatePurchasePaymentService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  async execute(dto: CreatePurchasePaymentDto, userId?: Types.ObjectId) /* : Promise<Payment>  */ {
    try {
      console.log('DTO', dto);
      const { company, purchaseOrder, supplier } = await this.prepareAndvalidateEntities(dto);

      console.log('PURCHASE ORDER', purchaseOrder);

      console.log('SUPPLIER', supplier);

      const beneficiary = this.buildBeneficiaryFromSupplier(supplier);
      const linkedInvoice = this.buildLinkedInvoiceFromPurchaseOrder(purchaseOrder);
      const paymentType = this.mapPaymentType(purchaseOrder.paymentType);
      const dueDate = this.calculateDueDate(purchaseOrder);
      const amount = purchaseOrder.summary?.total ?? purchaseOrder.totalAmount ?? 0;

      const payment = new this.paymentModel({
        companyId: company._id,
        supplierId: purchaseOrder.selectedSupplierId,
        purchaseOrderId: purchaseOrder._id,
        beneficiary,
        linkedInvoices: [linkedInvoice],
        totalInvoiceAmount: amount,
        approvedAmount: amount,
        pendingApprovalBalance: 0, // Fully approved from purchase order
        executedAmount: 0,
        pendingExecutionBalance: amount, // Ready to execute
        netPaymentAmount: amount,
        paymentType,
        creditDays: purchaseOrder.creditDays,
        paymentTerms: purchaseOrder.paymentTerms,
        dueDate,
        currency: purchaseOrder.currency,
        internalClassification: dto.internalClassification
          ? {
              departmentId:
                purchaseOrder.responsibleDepartment || dto.internalClassification.departmentId
                  ? new Types.ObjectId(dto.internalClassification.departmentId)
                  : undefined,
              areaId:
                purchaseOrder.areaId || dto.internalClassification.areaId
                  ? new Types.ObjectId(dto.internalClassification.areaId)
                  : undefined,
              costCenterId: dto.internalClassification.costCenterId
                ? new Types.ObjectId(dto.internalClassification.costCenterId)
                : undefined,
              costCenterName:
                dto.internalClassification.costCenterName ||
                'PURCHASE_ORDER_INTERNAL_CLASSIFICATION_COST_CENTER_NAME',
              expenseType: dto.internalClassification.expenseType || ExpenseType.OPERATIONAL,
            }
          : {
              departmentId: purchaseOrder.responsibleDepartment,
              areaId: purchaseOrder.areaId,
            },
        // bankingInfo: this.buildBankingInfoFromSupplier(supplier),
        createdBy: userId,
        history: [
          {
            eventType: 'created',
            eventDate: new Date(),
            userId,
            description: `Payment created from purchase order ${purchaseOrder.serial}`,
          },
        ],
      });

      return payment.save();
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  private buildBeneficiaryFromSupplier(
    supplier: Pick<
      Supplier,
      | 'name'
      | 'typeIdentification'
      | 'identificationNumber'
      | 'contactInformation'
      | 'email'
      | 'contactPhone'
      | 'address'
      | 'city'
      | 'bankAccount'
      | 'bankNumber'
      | 'bankAccountType'
      | 'verificationDigit'
    > & { _id: Types.ObjectId },
  ): Beneficiary {
    const primaryContact = supplier.contactInformation?.find((c) => c.isPrimary);
    const firstContact = supplier.contactInformation?.[0];
    const contact = primaryContact || firstContact;

    const primaryBankingInfo: BankingInfo = {
      bankName: supplier.bankAccount,
      accountNumber: supplier.bankNumber,
      accountType: supplier.bankAccountType,
      accountHolder: supplier.name,
    };

    const bankingInfo: BankingInfo[] = [
      {
        bankName: supplier.bankAccount,
        accountNumber: supplier.bankNumber,
        accountType: supplier.bankAccountType,
        accountHolder: supplier.name,
      },
    ];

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
      verificationDigit: supplier.verificationDigit,
      bankingInfo: primaryBankingInfo,
      bankingInfoAvailable: bankingInfo,
    };

    console.log('RECORD', record);

    return record;
  }

  private buildLinkedInvoiceFromPurchaseOrder(
    purchaseOrder: Pick<
      PurchaseOrder,
      | 'serial'
      | 'totalAmount'
      | 'summary'
      | 'orderDate'
      | 'createdAt'
      | 'paymentDate'
      | 'creditDays'
    > & { _id: Types.ObjectId },
  ): LinkedInvoice {
    const total = purchaseOrder.summary?.total ?? purchaseOrder.totalAmount ?? 0;

    return {
      invoiceNumber: purchaseOrder.serial || 'N/A',
      invoiceId: purchaseOrder._id,
      invoiceType: 'PurchaseOrder',
      issueDate: purchaseOrder.orderDate || purchaseOrder.createdAt || new Date(),
      dueDate: purchaseOrder.paymentDate || this.calculateDueDate(purchaseOrder),
      totalAmount: total,
      pendingBalance: total,
      amountApplied: total,
      remainingBalance: 0,
      isFullyPaid: false,
    };
  }

  private buildBankingInfoFromSupplier(
    supplier: Pick<Supplier, 'bankAccount' | 'bankNumber' | 'bankAccountType' | 'name'>,
  ) {
    if (!supplier.bankAccount || !supplier.bankNumber) {
      return undefined;
    }

    return {
      bankName: supplier.bankAccount,
      accountNumber: supplier.bankNumber,
      accountType: supplier.bankAccountType || 'N/A',
      accountHolder: supplier.name,
    };
  }

  private mapPaymentType(quotationPaymentType?: QuotationPaymentType): PaymentType {
    const mapping: Record<string, PaymentType> = {
      [QuotationPaymentType.CASH]: PaymentType.CASH,
      [QuotationPaymentType.CREDIT]: PaymentType.CREDIT,
    };

    return mapping[quotationPaymentType as string] || PaymentType.CREDIT;
  }

  private mapIdentificationType(typeIdentification?: string): IdentificationType {
    const mapping: Record<string, IdentificationType> = {
      nit: IdentificationType.NIT,
      NIT: IdentificationType.NIT,
      cc: IdentificationType.CC,
      CC: IdentificationType.CC,
      ce: IdentificationType.CE,
      CE: IdentificationType.CE,
      passport: IdentificationType.PASSPORT,
      PASSPORT: IdentificationType.PASSPORT,
      ti: IdentificationType.TI,
      TI: IdentificationType.TI,
    };

    return mapping[typeIdentification as string] || IdentificationType.OTHER;
  }

  private calculateDueDate(
    purchaseOrder: Pick<PurchaseOrder, 'paymentDate' | 'orderDate' | 'creditDays'>,
  ): Date {
    if (purchaseOrder.paymentDate) {
      return purchaseOrder.paymentDate;
    }

    const baseDate = purchaseOrder.orderDate || new Date();
    const creditDays = purchaseOrder.creditDays || 0;

    const dueDate = new Date(baseDate);

    dueDate.setDate(dueDate.getDate() + creditDays);

    return dueDate;
  }

  private async prepareAndvalidateEntities(dto: CreatePurchasePaymentDto) {
    const company = await this.companyModel.findById(dto.companyId, {
      _id: 1,
      name: 1,
    });

    if (!company) {
      throw new NotFoundException(`COMPANY_NOT_FOUND`);
    }
    const purchaseOrderBasic = await this.purchaseOrderModel.findById(dto.purchaseOrderId, {
      _id: 1,
      selectedSupplierId: 1,
    });

    if (!purchaseOrderBasic) {
      throw new NotFoundException(`PURCHASE_ORDER_NOT_FOUND`);
    }

    if (!purchaseOrderBasic.selectedSupplierId) {
      throw new BadRequestException('PURCHASE_ORDER_NO_SUPPLIER_SELECTED');
    }

    const [purchaseOrder, supplier] = await Promise.all([
      this.purchaseOrderModel.findById(dto.purchaseOrderId, PURCHASE_ORDER_PROJECTION).lean(),
      this.supplierModel
        .findById(purchaseOrderBasic.selectedSupplierId, SUPPLIER_PROJECTION)
        .lean(),
    ]);

    if (!supplier) {
      throw new NotFoundException(`SUPPLIER_NOT_FOUND`);
    }

    return {
      company,
      purchaseOrder,
      supplier,
    };
  }
}
