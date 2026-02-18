import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { PurchaseRequest, PurchaseRequestDocument } from '@shared/schemas/purchase-request.schema';
import { ItemModel, ItemType, TaxStrategy } from '@shared/enum/quotations.enum';
import { PurchaseOrderItemStatus, PurchaseOrderStatus } from '@shared/enum/purchase-order.enum';
import {
  PurchaseOrder,
  PurchaseOrderDocument,
  PurchaseOrderType,
} from '@shared/schemas/purchase-order.schema';
import { Currency } from '@shared/enum/generic.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { Department, DepartmentDocument } from '@shared/schemas/deparment.schema';
import { Area, AreaDocument } from '@shared/schemas/area.schema';

import { SendPurchaseOrderEmailToSupplier } from './send-purchase-order-email-to-supplier';
import { GeneratePurchaseOrderPdf } from './generate-purchase-order-pdf';
import { RegisterApprovedItems } from './register-approved-items';

export class PurchaseOrderCreationProcessor {
  private readonly logger = new Logger(PurchaseOrderCreationProcessor.name);

  constructor(
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(PurchaseRequest.name)
    private readonly purchaseRequestModel: Model<PurchaseRequestDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly departmentModel: Model<DepartmentDocument>,
    @InjectModel(Area.name)
    private readonly areaModel: Model<AreaDocument>,
    private readonly sendPurchaseOrderEmailToSupplier: SendPurchaseOrderEmailToSupplier,
    private readonly generatePurchaseOrderPdf: GeneratePurchaseOrderPdf,
    private readonly registerApprovedItems: RegisterApprovedItems,
  ) {}

  async execute(job: Job) {
    try {
      const { quotationId, prePurchaseOrderId, userId, createConsolidatedOrder } = job.data;

      console.log('DATA', job.data);

      this.logger.log(`⏳ Processing quotation approved event: ${quotationId}`);

      const [quotation, prePurchaseOrder] = await Promise.all([
        this.quotationModel.findById(quotationId),
        this.prePurchaseOrderModel.findById(prePurchaseOrderId),
      ]);

      const purchaseRequest = await this.purchaseRequestModel.findById(
        prePurchaseOrder.purchaseRequestId,
      );

      if (!quotation) {
        this.logger.error(`Quotation not found: ${quotationId}`);

        return;
      }

      if (!prePurchaseOrder) {
        this.logger.error(`Pre-purchase order not found: ${quotationId}`);
      }

      if (!purchaseRequest) {
        this.logger.error(`Purchase request not found: ${prePurchaseOrder.purchaseRequestId}`);
      }

      let taxExemptAmount = 0;
      let taxableBase = 0;

      if (quotation.taxStrategy === TaxStrategy.GLOBAL && quotation.globalTaxRate) {
        quotation.items.forEach((item) => {
          const itemSubtotal = item.unitPrice * item.quantity;

          if (quotation.globalTaxRate === 0) {
            taxExemptAmount += itemSubtotal;
          } else {
            taxableBase += itemSubtotal;
          }
        });
      } else if (quotation.taxStrategy === TaxStrategy.PER_ITEM) {
        quotation.items.forEach((item) => {
          const itemSubtotal = item.unitPrice * item.quantity;

          if (item.taxRate) {
            taxableBase += itemSubtotal;
          } else {
            taxExemptAmount += itemSubtotal;
          }
        });
      } else {
        // No taxStrategy: all is tax-exempt
        const subtotal = quotation.items.reduce(
          (acc, item) => acc + item.unitPrice * item.quantity,
          0,
        );

        taxExemptAmount = subtotal;
      }

      let summary;

      if (quotation.summary) {
        summary = {
          subtotal: quotation.summary.subtotal || 0,
          totalDiscount: quotation.summary.totalDiscount || 0,
          taxExemptAmount: Math.round(taxExemptAmount * 100) / 100,
          taxableBase: Math.round(taxableBase * 100) / 100,
          taxAmount: quotation.summary.taxAmount || 0,
          taxRate: quotation.taxStrategy === TaxStrategy.GLOBAL ? quotation.globalTaxRate : null,
          shippingCost: quotation.summary.shippingCost || 0,
          total: quotation.summary.total || 0,
        };
      } else {
        const subtotal = quotation.items.reduce(
          (acc, item) => acc + item.unitPrice * item.quantity,
          0,
        );

        let taxAmount = 0;
        let taxExemptAmount = 0;
        let taxableBase = 0;

        if (quotation.taxStrategy === TaxStrategy.GLOBAL && quotation.globalTaxRate) {
          quotation.items.forEach((item) => {
            const itemSubtotal = item.unitPrice * item.quantity;

            if (quotation.globalTaxRate === 0) {
              taxExemptAmount += itemSubtotal;
            } else {
              taxableBase += itemSubtotal;
            }
          });

          taxAmount = (subtotal * quotation.globalTaxRate) / 100;
        } else if (quotation.taxStrategy === TaxStrategy.PER_ITEM) {
          taxAmount = quotation.items.reduce((acc, item) => {
            const itemSubtotal = item.unitPrice * item.quantity;

            if (item.taxRate) {
              taxableBase += itemSubtotal;

              return acc + (itemSubtotal * item.taxRate) / 100;
            } else {
              taxExemptAmount += itemSubtotal;

              return acc;
            }
          }, 0);
        } else {
          taxExemptAmount = subtotal;
        }

        const globalDiscountPercentage = quotation.globalDiscountPercentage || 0;
        const baseForDiscount = subtotal + taxAmount;
        const totalDiscount = +((baseForDiscount * globalDiscountPercentage) / 100).toFixed(2);

        const shippingCost = quotation.shippingCost || 0;

        const total = subtotal + taxAmount - totalDiscount + shippingCost;

        summary = {
          subtotal: Math.round(subtotal * 100) / 100,
          totalDiscount: Math.round(totalDiscount * 100) / 100,
          taxExemptAmount: Math.round(taxExemptAmount * 100) / 100,
          taxableBase: Math.round(taxableBase * 100) / 100,
          taxAmount: Math.round(taxAmount * 100) / 100,
          taxRate: quotation.taxStrategy === TaxStrategy.GLOBAL ? quotation.globalTaxRate : null,
          shippingCost: shippingCost,
          total: Math.round(total * 100) / 100,
        };
      }

      const itemsPurchaseOrder = quotation.items.map((item) => {
        if (quotation.taxStrategy === TaxStrategy.GLOBAL) {
          item.taxRate = quotation?.globalTaxRate || 0;
          item.status = PurchaseOrderItemStatus.PENDING;
        }

        return {
          ...item,
          itemModel: item.type === ItemType.PRODUCT ? ItemModel.PRODUCT : ItemModel.SERVICE,
          quantityPendingReceipt: item.quantity,
          quantityReceived: 0,
          quantityPendingDelivery: 0,
          quantityDelivered: 0,
        };
      });

      const purchaseOrder: PurchaseOrder = {
        companyId: prePurchaseOrder.companyId,
        purchaseRequestId: prePurchaseOrder.purchaseRequestId,
        quotationId: quotationId,
        items: itemsPurchaseOrder,
        totalAmount: quotation?.summary?.total || 0,
        taxes: quotation?.summary?.taxAmount || 0,
        currency: Currency.COP,
        paymentMethod: quotation?.paymentMethod || null,
        paymentType: quotation?.paymentTerms?.method || null,
        creditDays: quotation?.paymentTerms?.creditDays || null,
        paymentSupportDocuments: [],
        summary: summary,
        requestBy: purchaseRequest.requestBy,
        selectedSupplierId: quotation?.supplierId,
        status: PurchaseOrderStatus.new,
        signatureBy: [],
        paymentTerms: '',
        orderDate: new Date(),
        approvedBy: this.passToObjectId(userId),
        approvedDate: new Date(),
        priority: prePurchaseOrder?.priority,
        createdBy: this.passToObjectId(userId),
        responsibleDepartment: prePurchaseOrder?.departmentId,
        areaId: prePurchaseOrder?.areaId,
        documentUrls: [],
      };

      const purchaseOrderCreated = await this.purchaseOrderModel.create(purchaseOrder);

      this.logger.log(`☑️ New Purchase has been created ${purchaseOrderCreated.serial}`);

      const buffer = await this.generatePurchaseOrderPdf.generatePdf(purchaseOrderCreated._id);

      await this.sendPurchaseOrderEmailToSupplier.sendEmail(
        String(purchaseOrderCreated._id),
        buffer,
      );

      const itemsApproved = quotation.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        purchaseOrderId: purchaseOrderCreated._id,
      }));

      await this.registerApprovedItems.registerApprovedItems(prePurchaseOrder._id, itemsApproved);

      // ============================================
      // CREATE CONSOLIDATED ORDER FOR PARENT COMPANY
      // ============================================
      if (createConsolidatedOrder) {
        await this.createParentCompanyOrder({
          purchaseOrderCreated,
          quotation,
          prePurchaseOrder,
          purchaseRequest,
          itemsPurchaseOrder,
          summary,
          userId,
        });
      } else {
        this.logger.log('📦 Consolidated order not requested, skipping...');
      }
    } catch (error) {
      console.log(error);
      this.logger.error('Error processing quotation approved event:', error);
    }
  }

  private readonly passToObjectId = (id: string) => new Types.ObjectId(id);

  /**
   * Creates a consolidated purchase order for the parent company
   * This order contains snapshots of all related data since parent company
   * doesn't have access to child company's entities
   */
  private async createParentCompanyOrder(data: {
    purchaseOrderCreated: any;
    quotation: any;
    prePurchaseOrder: any;
    purchaseRequest: any;
    itemsPurchaseOrder: any[];
    summary: any;
    userId: string;
  }) {
    const {
      purchaseOrderCreated,
      quotation,
      prePurchaseOrder,
      purchaseRequest,
      itemsPurchaseOrder,
      summary,
      userId,
    } = data;

    // Get company with parentCompany
    const company = await this.companyModel
      .findById(prePurchaseOrder.companyId)
      .select('_id name parentCompany')
      .lean();

    if (!company?.parentCompany) {
      this.logger.log('📦 No parent company found, skipping consolidated order');

      return;
    }

    this.logger.log(`📦 Creating consolidated order for parent company: ${company.parentCompany}`);

    // Fetch all required data for snapshots
    const [supplier, requestByUser, department, area] = await Promise.all([
      this.supplierModel
        .findById(quotation.supplierId, {
          name: 1,
          nit: 1,
          identificationNumber: 1,
          state: 1,
          contactInformation: 1,
          bankAccount: 1,
          bankNumber: 1,
          bankAccountType: 1,
          paymentMethod: 1,
          creditDays: 1,
        })
        .lean(),
      this.userModel
        .findById(purchaseRequest.requestBy, {
          fullName: 1,
          name: 1,
          lastName: 1,
          hiringDate: 1,
          position: 1,
          department: 1,
        })
        .populate([
          {
            path: 'position',
            options: {
              lean: true,
              projection: {
                name: 1,
              },
            },
          },
          {
            path: 'departmentId',
            options: {
              lean: true,
              projection: {
                name: 1,
              },
            },
          },
        ])
        .lean<{
          _id: Types.ObjectId;
          fullName?: string;
          name?: string;
          lastName?: string;
          hiringDate?: Date;
          position?: { _id: Types.ObjectId; name?: string }[];
          department?: { _id: Types.ObjectId; name?: string };
        }>(),
      this.departmentModel.findById(prePurchaseOrder.departmentId).select('name').lean(),
      this.areaModel.findById(prePurchaseOrder.areaId).select('name').lean(),
    ]);

    console.log({
      requestByUser,
      department,
      area,
    });

    // Build supplier contact info
    const supplierContact = supplier?.contactInformation?.[0];

    // Create consolidated order with snapshots
    const consolidatedOrder: Partial<PurchaseOrder> = {
      companyId: company.parentCompany,
      orderType: PurchaseOrderType.CONSOLIDATED,
      originPurchaseOrderId: purchaseOrderCreated._id,
      originCompanyId: prePurchaseOrder.companyId,

      // Same core data
      quotationId: quotation._id,
      selectedSupplierId: quotation.supplierId,
      items: itemsPurchaseOrder,
      totalAmount: quotation?.summary?.total || 0,
      taxes: quotation?.summary?.taxAmount || 0,
      currency: Currency.COP,
      paymentMethod: quotation?.paymentMethod || null,
      paymentType: quotation?.paymentTerms?.method || null,
      creditDays: quotation?.paymentTerms?.creditDays || null,
      paymentSupportDocuments: [],
      summary: summary,
      status: PurchaseOrderStatus.new,
      signatureBy: [],
      paymentTerms: '',
      orderDate: new Date(),
      approvedBy: this.passToObjectId(userId),
      approvedDate: new Date(),
      priority: prePurchaseOrder?.priority,
      createdBy: this.passToObjectId(userId),
      documentUrls: [],

      // Null references (belong to child company)
      purchaseRequestId: null,
      responsibleDepartment: null,
      areaId: null,

      // SNAPSHOTS
      responsibleSnapshot: {
        fullName: requestByUser?.fullName || `${requestByUser?.name} ${requestByUser?.lastName}`,
        position: requestByUser?.position?.[0]?.name,
        department: requestByUser?.department?.name,
        hiringDate: requestByUser?.hiringDate,
      },
      areaSnapshot: {
        areaName: area?.name,
        reason: purchaseRequest?.description,
      },
      preOrderSnapshot: {
        serial: prePurchaseOrder?.serial,
        quotationSerial: quotation?.serial,
        supplierName: supplier?.name,
      },
      quotationSnapshot: {
        serial: quotation?.serial,
        status: quotation?.status,
        summary: quotation?.summary
          ? {
              subtotal: quotation.summary.subtotal,
              taxAmount: quotation.summary.taxAmount,
              total: quotation.summary.total,
            }
          : undefined,
      },
      supplierSnapshot: {
        name: supplier?.name,
        nit: supplier?.identificationNumber,
        identificationNumber: supplier?.identificationNumber,
        status: supplier?.state,
        contactPerson: supplierContact?.area,
        address: supplierContact?.address,
        phone: supplierContact?.phone,
        city: supplierContact?.city,
        bankName: supplier?.bankAccount,
        bankAccountNumber: supplier?.bankNumber,
        bankAccountType: supplier?.bankAccountType,
        paymentMethod: supplier?.paymentMethod,
        creditDays: supplier?.creditDays,
        advisorName: purchaseOrderCreated?.businessAdvisor?.name,
        advisorPosition: purchaseOrderCreated?.businessAdvisor?.position,
        advisorPhone: purchaseOrderCreated?.businessAdvisor?.phone,
        advisorEmail: purchaseOrderCreated?.businessAdvisor?.email,
      },
    };

    const parentOrderCreated = await this.purchaseOrderModel.create(consolidatedOrder);

    console.log({
      parentOrderCreated,
    });

    this.logger.log(
      `☑️ Consolidated Purchase Order created for parent: ${parentOrderCreated.serial}`,
    );

    // Generate PDF and send email for parent company order
    const buffer = await this.generatePurchaseOrderPdf.generatePdf(parentOrderCreated._id);

    await this.sendPurchaseOrderEmailToSupplier.sendEmail(String(parentOrderCreated._id), buffer);

    this.logger.log(`📧 Email sent for consolidated order: ${parentOrderCreated.serial}`);
  }
}
