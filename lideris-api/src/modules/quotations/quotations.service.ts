import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  ItemSnapshot,
  Quotation,
  QuotationDocument,
  QuotationSummary,
} from '@shared/schemas/quotation.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { User } from '@shared/schemas/user.schema';
import { Model, Types, UpdateQuery } from 'mongoose';
import {
  ItemModel,
  ItemType,
  PaymentType,
  QuotationStatus,
  TaxStrategy,
  ConditionPayment,
} from '@shared/enum/quotations.enum';
import { Product, ProductDocument } from '@shared/schemas/product.schema';
import { Service, ServiceDocument } from '@shared/schemas/service.schema';
import {
  AddItemDto,
  ItemDto,
  itemsQuotation,
  UpdateItemQuantitiesDto,
  UpdateQuotationDto,
} from '@shared/dtos/quotes/quotations.dto';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import {
  PrePurchaseOrder,
  PrePurchaseOrderDocument,
} from '@shared/schemas/pre-purchase-order.schema';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { ItemPurchase, PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { HistoryEntityType, HistoryStatus, HistoryType } from '@shared/enum/generic.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrePurchaseOrderStatus } from '@shared/enum/pre-purchase-order.enum';

@Injectable()
export class QuotationsService {
  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
    @InjectModel(Supplier.name) private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
    @InjectModel(Service.name) private readonly serviceModel: Model<ServiceDocument>,
    @InjectModel(PrePurchaseOrder.name)
    private readonly prePurchaseOrderModel: Model<PrePurchaseOrderDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Finds a single quotation by its ID
   * @param id - The ID of the quotation to find
   * @returns Promise containing the found quotation
   * @throws HttpException if quotation is not found or query fails
   */
  async getQuotationById(id: string) {
    try {
      type QuotationPopulated = Quotation & {
        prePurchaseOrderId: {
          purchaseRequestId: {
            items: Array<{ quantity: number }>;
          };
        };
      };

      const quotation = await this.quotationModel
        .findById(id)
        .populate([
          {
            path: 'companyId',
            model: Company.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                name: 1,
              },
            },
          },
          {
            path: 'prePurchaseOrderId',
            model: PrePurchaseOrder.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                title: 1,
              },
            },
            populate: {
              path: 'purchaseRequestId',
              model: PurchaseRequest.name,
              options: {
                lean: true,
                projection: {
                  _id: 1,
                  items: 1,
                },
              },
            },
          },
          {
            path: 'supplierId',
            model: Supplier.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                name: 1,
              },
            },
          },
          {
            path: 'createdBy',
            model: User.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                fullName: 1,
                name: 1,
                lastName: 1,
              },
            },
          },
          {
            path: 'documentUrls',
            model: 'Document',
            options: {
              lean: true,
              sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
            },
            populate: {
              path: 'documentIds',
              model: 'Document',
              options: {
                lean: true,
                sort: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
              },
            },
          },
          {
            path: 'requestReviewBy',
            model: User.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                fullName: 1,
                name: 1,
                lastName: 1,
              },
            },
          },
          {
            path: 'requestReviewDoneBy',
            model: User.name,
            options: {
              lean: true,
              projection: {
                _id: 1,
                fullName: 1,
                name: 1,
                lastName: 1,
              },
            },
          },
        ])
        .lean<QuotationPopulated>();

      if (!quotation) throw new HttpException('Quotation not found', HttpStatus.NOT_FOUND);

      const requestItemsLength =
        quotation?.prePurchaseOrderId?.purchaseRequestId?.items?.filter((item) => item.quantity > 0)
          .length || 0;
      const itemsQuotationLength = quotation?.items?.length;

      const quotationWithItems = {
        ...quotation,
        itemsQuotationLength,
        requestItemsLength,
      };

      return quotationWithItems;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an existing quotation
   * @param id - The ID of the quotation to update
   * @param updateQuotationDto - The DTO containing updated quotation data
   * @returns Promise containing the updated quotation
   * @throws HttpException if quotation is not found or update fails
   */
  async updateQuotation(
    id: string,
    updateQuotationDto: UpdateQuotationDto,
    user?: string,
  ): Promise<QuotationDocument> {
    try {
      let eventMessage = 'Quotation updated';

      type ProductItem = {
        _id: string;
        quantity: number;
        type: 'product';
        idProduct: string;
      };

      type ServiceItem = {
        _id: string;
        quantity: number;
        type: 'service';
        idService: string;
      };

      type QuotationPopulated = Quotation & {
        _id: string;
        prePurchaseOrderId: {
          _id: string;
          items: Array<ProductItem | ServiceItem>;
          quotationIds: Array<string>;
        };
      };

      type itemsQuotation = {
        type: 'product' | 'service';
        itemModel: 'Product' | 'Service';
        itemId: string;
        quantity: number;
        pendingApproval: number;
      };

      const quotation = await this.quotationModel
        .findById(id)
        .where({ deletedAt: null })
        .populate({
          path: 'prePurchaseOrderId',
          model: PrePurchaseOrder.name,
          options: {
            lean: true,
            projection: {
              _id: 1,
              purchaseRequestId: 1,
              items: 1,
              quotationIds: 1,
            },
          },
        })
        .lean<QuotationPopulated>();

      if (!quotation) throw new HttpException('Quotation not found', HttpStatus.NOT_FOUND);

      if (quotation.status === QuotationStatus.APPROVED) {
        throw new HttpException(
          'Quotation is approved, you cannot update it',
          HttpStatus.BAD_REQUEST,
        );
      }

      const originalStatus = quotation.status as QuotationStatus;

      const purchaseRequestItems = quotation.prePurchaseOrderId?.items.map(
        (item: any): itemsQuotation => ({
          type: item.idProduct ? 'product' : 'service',
          itemId: item.idProduct || item.idService,
          quantity: item.quantity,
          itemModel: item.type === 'product' ? 'Product' : 'Service',
          pendingApproval: item.pendingApproval,
        }),
      );

      const updateQuery: UpdateQuery<Quotation> = { ...updateQuotationDto };

      // Update items
      if (updateQuotationDto.addOrRemoveItems) {
        for (const item of updateQuotationDto.addOrRemoveItems) {
          if (item.action === AddOrRemoveQuery.ADD) {
            const itemPurchase = purchaseRequestItems.find(
              (itemPurchase: itemsQuotation) =>
                itemPurchase.itemId.toString() === item.itemId.toString(),
            );

            if (!itemPurchase) {
              throw new HttpException(
                'Item not found on the purchase request',
                HttpStatus.BAD_REQUEST,
              );
            }

            if (itemPurchase.type !== item.type) {
              throw new HttpException(
                `Item type does not match the type on the purchase request: ${itemPurchase.type} !== ${item.type}: ${itemPurchase.itemId} !== ${item.itemId}`,
                HttpStatus.BAD_REQUEST,
              );
            }

            if (itemPurchase.pendingApproval < item.quantity) {
              throw new HttpException(
                'Item quantity exceeds the quantity on the purchase request',
                HttpStatus.BAD_REQUEST,
              );
            }

            const itemExist = await this.itemsExist([item]);

            const itemSnapshot: ItemSnapshot = {
              type: item.type,
              itemId: itemExist._id,
              name: itemExist.name,
              description: itemExist?.description,
              snapshotDate: new Date(),
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              subTotalPerItem: item.unitPrice * item.quantity,
              images: itemExist.images,
              itemModel: itemExist.type === 'product' ? ItemModel.PRODUCT : ItemModel.SERVICE,
            };

            if (
              quotation.items.some(
                (item) => item.itemId.toString() === itemSnapshot.itemId.toString(),
              )
            ) {
              throw new HttpException(
                'Item already exists on the quotation',
                HttpStatus.BAD_REQUEST,
              );
            }

            if (!updateQuery.$push) {
              updateQuery.$push = { items: { $each: [] } };
            }

            updateQuery.$push.items.$each.push(itemSnapshot);
          }
          if (item.action === AddOrRemoveQuery.REMOVE) {
            if (
              !quotation.items.some((item) => item.itemId.toString() === item.itemId.toString())
            ) {
              throw new HttpException('Item not found on the quotation', HttpStatus.BAD_REQUEST);
            }

            if (!updateQuery.$pull) updateQuery.$pull = { items: {} };

            updateQuery.$pull.items = {
              itemId: item.itemId,
            };
          }
        }
      }

      // Update item quantities
      if (updateQuotationDto.updateItemQuantities?.length) {
        await this.processQuantityUpdates(
          updateQuotationDto.updateItemQuantities,
          quotation,
          updateQuery,
          purchaseRequestItems,
        );
      }

      // Update taxRate
      if (updateQuotationDto.taxStrategy === TaxStrategy.PER_ITEM) {
        if (!updateQuotationDto.updateItemTaxes?.length) {
          throw new HttpException(
            'When tax strategy is PER_ITEM you must send updateItemTaxes',
            HttpStatus.BAD_REQUEST,
          );
        }

        if (updateQuotationDto.updateItemTaxes.length !== quotation.items.length) {
          throw new HttpException(
            `All ${quotation.items.length} items must include a taxRate when strategy is PER_ITEM`,
            HttpStatus.BAD_REQUEST,
          );
        }

        if (!updateQuery.$set) updateQuery.$set = {};
        if (!updateQuery.arrayFilters) updateQuery.arrayFilters = [];

        updateQuotationDto.updateItemTaxes.forEach(({ itemId, taxRate }, index) => {
          const exists = quotation.items.some((item: ItemSnapshot) => {
            return item.itemId.toString() === itemId.toString();
          });

          if (!exists) {
            throw new HttpException(
              `Item ${itemId} not found in quotation`,
              HttpStatus.BAD_REQUEST,
            );
          }

          const alias = `elem${index}`;

          updateQuery.$set[`items.$[${alias}].taxRate`] = taxRate;
          updateQuery.arrayFilters.push({
            [`${alias}.itemId`]: new Types.ObjectId(itemId),
          });

          updateQuery.globalTaxRate = 0;
        });
      }

      // Update taxStrategy
      if (updateQuotationDto.taxStrategy) {
        if (
          updateQuotationDto.taxStrategy === TaxStrategy.GLOBAL &&
          (updateQuotationDto.globalTaxRate === undefined ||
            updateQuotationDto.globalTaxRate === null)
        ) {
          throw new HttpException(
            'Global tax rate is required when tax strategy is global',
            HttpStatus.BAD_REQUEST,
          );
        }

        if (updateQuotationDto.taxStrategy === TaxStrategy.GLOBAL) {
          if (!updateQuery.$set) updateQuery.$set = {};

          updateQuery.$set['items.$[].taxRate'] = 0;
        }
      }

      // Update documentUrls
      if (updateQuotationDto.addOrRemoveDocumentUrls?.length) {
        for (const { action, documentUrl } of updateQuotationDto.addOrRemoveDocumentUrls) {
          if (action === AddOrRemoveQuery.ADD) {
            if (!updateQuery.$addToSet) updateQuery.$addToSet = {};

            if (!updateQuery.$addToSet.documentUrls)
              updateQuery.$addToSet.documentUrls = { $each: [] };

            updateQuery.$addToSet.documentUrls.$each.push(documentUrl);
          }

          if (action === AddOrRemoveQuery.REMOVE) {
            const exists = quotation.documentUrls.some((url) => documentUrl.includes(url));

            if (!exists) {
              throw new HttpException(
                `Document URL ${documentUrl} not found in quotation`,
                HttpStatus.BAD_REQUEST,
              );
            }

            if (!updateQuery.$pull) updateQuery.$pull = {};
            if (!updateQuery.$pull.documentUrls) updateQuery.$pull.documentUrls = { $in: [] };

            updateQuery.$pull.documentUrls.$in.push(documentUrl);
          }
        }
      }

      // Update PaymentTerms
      if (
        updateQuotationDto.paymentTerms &&
        updateQuotationDto.paymentTerms.method === PaymentType.CREDIT
      ) {
        // if (!updateQuotationDto.paymentTerms.creditDays) {
        //   throw new HttpException(
        //     'Credit days are required when payment method is CREDIT',
        //     HttpStatus.BAD_REQUEST,
        //   );
        // }
        updateQuery.paymentTerms = updateQuotationDto.paymentTerms;
      }

      if (updateQuotationDto.paymentTerms?.conditionPayment) {
        if (
          updateQuotationDto.paymentTerms.conditionPayment ===
          ConditionPayment.PARTIAL_PAYMENT_ON_DELIVERY
        ) {
          if (!updateQuotationDto.paymentTerms.advancePercentage) {
            throw new HttpException(
              'ADVANCE_PERCENTAGE_IS_REQUIRED_WHEN_CONDITION_PAYMENT_IS_PARTIAL_PAYMENT_ON_DELIVERY',
              HttpStatus.BAD_REQUEST,
            );
          }
        }

        if (
          updateQuotationDto.paymentTerms.conditionPayment ===
          ConditionPayment.PARTIAL_PAYMENT_AND_DEFERRED_BALANCE
        ) {
          if (!updateQuotationDto.paymentTerms.deferredBalanceDays) {
            throw new HttpException(
              'DEFERRED_BALANCE_DAYS_IS_REQUIRED_WHEN_CONDITION_PAYMENT_IS_PARTIAL_PAYMENT_AND_DEFERRED_BALANCE',
              HttpStatus.BAD_REQUEST,
            );
          }
        }
      }

      // Update status
      if (updateQuotationDto.status === QuotationStatus.APPROVED) {
        if (!user) {
          throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
        }

        if (!updateQuotationDto.justificationForApproval) {
          throw new HttpException(
            'Justification for approval is required when status is APPROVED',
            HttpStatus.BAD_REQUEST,
          );
        }

        updateQuery.status = QuotationStatus.APPROVED;
        updateQuery.approvalDate = new Date();
        updateQuery.approvalBy = new Types.ObjectId(user);

        if (!updateQuery.$unset) updateQuery.$unset = {};
        updateQuery.$unset.rejectionReason = '';
        updateQuery.$unset.rejectionBy = '';
        updateQuery.$unset.rejectionDate = '';

        this.eventEmitter.emit('quotation-approved', quotation._id.toString(), user);

        eventMessage = 'QUOTATION_APPROVED';
      }

      // Update status
      if (updateQuotationDto.status === QuotationStatus.REJECTED) {
        if (!user) {
          throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
        }

        if (!updateQuotationDto.rejectionReason) {
          throw new HttpException(
            'Rejection reason is required when status is REJECTED',
            HttpStatus.BAD_REQUEST,
          );
        }

        updateQuery.rejectionReason = updateQuotationDto.rejectionReason;
        updateQuery.rejectionDate = new Date();
        updateQuery.rejectionBy = new Types.ObjectId(user);

        eventMessage = 'QUOTATION_REJECTED';
      }

      const updatedQuote = await this.quotationModel
        .findByIdAndUpdate(id, updateQuery, { new: true, arrayFilters: updateQuery.arrayFilters })
        .exec();

      const summary = this.calculateSummary(updatedQuote);

      updatedQuote.summary = summary;
      await updatedQuote.save();

      // Change pre order status to quoted only when the quotation is approved on database
      if (
        originalStatus !== QuotationStatus.APPROVED &&
        updatedQuote.status === QuotationStatus.APPROVED
      ) {
        await this.prePurchaseOrderModel.findByIdAndUpdate(
          quotation.prePurchaseOrderId,
          { status: PrePurchaseOrderStatus.QUOTED },
          { new: true },
        );

        this.eventEmitter.emit('pre-purchase-order-history', {
          entityId: quotation.prePurchaseOrderId,
          entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
          userId: user,
          type: HistoryType.EDITION,
          status: HistoryStatus.SUCCESS,
          event: 'PRE_PURCHASE_ORDER_QUOTED',
        });
      }

      if (
        updateQuotationDto.status &&
        (updateQuotationDto.status !== null || updateQuotationDto.status !== undefined) &&
        (updateQuotationDto.status === QuotationStatus.APPROVED ||
          updateQuotationDto.status === QuotationStatus.REJECTED)
      ) {
        this.eventEmitter.emit(
          'preorder-quoation-updated-status',
          updatedQuote._id.toString(),
          user,
          updatedQuote.status,
        );
      } else {
        this.eventEmitter.emit('preorder-quoation-updated', updatedQuote._id.toString(), user);
      }
      this.eventEmitter.emit('pre-purchase-order-history', {
        entityId: quotation.prePurchaseOrderId,
        entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
        userId: user,
        type: HistoryType.EDITION,
        status: HistoryStatus.SUCCESS,
        event: eventMessage,
      });

      return updatedQuote;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes a quotation by its ID
   * @param id - The ID of the quotation to delete
   * @returns Promise containing the deleted quotation
   * @throws HttpException if quotation is not found or deletion fails
   */
  async deleteQuote(id: string, user?: string): Promise<QuotationDocument> {
    try {
      const quotation = await this.quotationModel.findById(id).lean();

      if (!quotation) throw new HttpException('Quotation not found', HttpStatus.NOT_FOUND);

      if (
        quotation.status === QuotationStatus.APPROVED ||
        quotation.status === QuotationStatus.REJECTED
      ) {
        throw new HttpException(
          'Quotation cannot be deleted because it is approved or rejected',
          HttpStatus.BAD_REQUEST,
        );
      }

      const updatedQuotation = await this.quotationModel.findByIdAndUpdate(
        id,
        {
          deletedAt: new Date(),
        },
        { new: true },
      );

      await this.prePurchaseOrderModel.findByIdAndUpdate(
        quotation.prePurchaseOrderId,
        { $pull: { quotationIds: id } },
        { new: true },
      );

      this.eventEmitter.emit(
        'preorder-quoation-updated-status',
        quotation._id.toString(),
        user,
        QuotationStatus.DELETED,
      );

      this.eventEmitter.emit('pre-purchase-order-history', {
        entityId: quotation.prePurchaseOrderId,
        entityType: HistoryEntityType.PRE_PURCHASE_ORDER,
        userId: user,
        type: HistoryType.DELETION,
        status: HistoryStatus.SUCCESS,
        event: 'QUOTATION_DELETED',
      });

      return quotation;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private canQuoteItem(item: ItemPurchase, quantity: number): boolean {
    return item.pendingApproval >= quantity;
  }

  /**
   * Process quantity updates with validation
   */
  private async processQuantityUpdates(
    updateItemQuantities: UpdateItemQuantitiesDto[],
    quotation: Quotation,
    updateQuery: UpdateQuery<Quotation>,
    purchaseRequestItems: itemsQuotation[],
  ) {
    if (!updateQuery.$set) updateQuery.$set = {};
    if (!updateQuery.arrayFilters) updateQuery.arrayFilters = [];

    updateItemQuantities.forEach(({ itemId, quantity, unitPrice }, index) => {
      const itemExists = quotation.items.find((item: ItemSnapshot) => {
        return item.itemId.toString() === itemId.toString();
      });

      if (!itemExists) {
        throw new HttpException(`Item ${itemId} not found in quotation`, HttpStatus.BAD_REQUEST);
      }

      const itemInRequest = purchaseRequestItems.find(
        (reqItem: itemsQuotation) => reqItem.itemId.toString() === itemId.toString(),
      );

      if (!itemInRequest) {
        throw new HttpException(
          `Item ${itemId} not found in purchase request`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Validación de cantidad
      if (quantity !== undefined) {
        if (quantity <= 0) {
          throw new HttpException(
            `Quantity must be greater than 0 for item ${itemId}`,
            HttpStatus.BAD_REQUEST,
          );
        }

        if (quantity > itemInRequest.pendingApproval) {
          throw new HttpException(
            `Quantity ${quantity} exceeds the allowed quantity ${itemInRequest.pendingApproval} in the purchase request for item ${itemId}`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }

      // Validación de precio
      if (unitPrice !== undefined && unitPrice <= 0) {
        throw new HttpException(
          `Unit price must be greater than 0 for item ${itemId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const alias = `qtyElem${index}`;

      if (quantity !== undefined) {
        updateQuery.$set[`items.$[${alias}].quantity`] = quantity;
      }

      if (unitPrice !== undefined) {
        updateQuery.$set[`items.$[${alias}].unitPrice`] = unitPrice;
      }

      // Recalcular subTotalPerItem usando valores actuales si no vienen nuevos
      const finalQuantity = quantity ?? itemExists.quantity;
      const finalUnitPrice = unitPrice ?? itemExists.unitPrice;

      updateQuery.$set[`items.$[${alias}].subTotalPerItem`] = finalQuantity * finalUnitPrice;

      updateQuery.arrayFilters.push({
        [`${alias}.itemId`]: new Types.ObjectId(itemId),
      });
    });
  }

  /**
   * Calculates the summary of a quotation
   * @param quotation - The quotation to calculate the summary
   * @returns The summary of the quotation
   */
  private calculateSummary(quotation: Quotation): QuotationSummary {
    const subtotal = quotation.items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

    let taxAmount = 0;

    if (quotation.taxStrategy === TaxStrategy.GLOBAL && quotation.globalTaxRate) {
      taxAmount = (subtotal * quotation.globalTaxRate) / 100;
    }

    if (quotation.taxStrategy === TaxStrategy.PER_ITEM) {
      taxAmount = quotation.items.reduce((acc, item) => {
        if (item.taxRate) {
          return acc + (item.unitPrice * item.quantity * item.taxRate) / 100;
        }

        return acc;
      }, 0);
    }

    const globalDiscountPercentage = quotation.globalDiscountPercentage || 0;
    const baseForDiscount = subtotal + taxAmount; // ← Aquí está la diferencia
    const totalDiscount = +((baseForDiscount * globalDiscountPercentage) / 100).toFixed(2);

    const shippingCost = quotation.shippingCost || 0;

    const total = subtotal + taxAmount - totalDiscount + shippingCost;

    return {
      subtotal,
      totalDiscount,
      taxAmount,
      shippingCost,
      total,
    };
  }

  /**
   * Checks if the items exist in the database
   * @param items - The items to check
   * @returns The product or service found
   * @throws HttpException if the item is not found
   */
  private async itemsExist(
    items: AddItemDto[] | ItemDto[],
  ): Promise<ProductDocument | ServiceDocument> {
    try {
      console.log('ITEMS ON EXIST', items);

      let product: ProductDocument;
      let service: ServiceDocument;

      for (const item of items) {
        if (item.type === ItemType.PRODUCT) {
          product = await this.productModel.findById(item.itemId).lean();

          if (!product) throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
        } else if (item.type === ItemType.SERVICE) {
          service = await this.serviceModel.findById(item.itemId).lean();

          if (!service) throw new HttpException('Service not found', HttpStatus.NOT_FOUND);
        } else {
          throw new HttpException('Item type not found', HttpStatus.NOT_FOUND);
        }
      }

      return product || service;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
