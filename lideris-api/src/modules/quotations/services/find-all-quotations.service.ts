import { pipeline } from 'stream';

import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { QueryQuotationDto } from '@shared/dtos/quotes/quotations.dto';
import { Quotation, QuotationDocument } from '@shared/schemas/quotation.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Model, PipelineStage, Types } from 'mongoose';

@Injectable()
export class FindAllQuotationsService {
  constructor(
    @InjectModel(Quotation.name) private readonly quotationModel: Model<QuotationDocument>,
  ) {}

  async execute(
    queryQuotationDto: QueryQuotationDto,
  ): Promise<PaginationResponseDto<QuotationDocument>> {
    try {
      const pipeline: PipelineStage[] = await this.buildPipeline(queryQuotationDto);

      const quotations = await this.quotationModel.aggregate(pipeline);

      const total = await this.quotationModel.countDocuments({
        companyId: new Types.ObjectId(queryQuotationDto.companyId),
        deletedAt: null,
        prePurchaseOrderId: new Types.ObjectId(queryQuotationDto.prePurchaseOrderId),
      });

      const quotationsWithitemsQuotation = quotations.map((quotation) => {
        const requestItemsLength = quotation.prePurchaseOrder.purchaseRequest.items.filter(
          (item) => item.quantity > 0,
        ).length;
        const itemsQuotationLength = quotation.items.length;

        return {
          ...quotation,
          itemsQuotationLength,
          requestItemsLength,
        };
      });

      return paginateDataUtil(quotationsWithitemsQuotation, total, queryQuotationDto);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private async buildPipeline(queryQuotationDto: QueryQuotationDto): Promise<PipelineStage[]> {
    try {
      const limit = parseInt(queryQuotationDto.limit as any) || 10;
      const skip = parseInt(queryQuotationDto.skip as any) || 0;

      const { search } = queryQuotationDto;

      const pipeline: PipelineStage[] = [
        {
          $match: {
            companyId: new Types.ObjectId(queryQuotationDto.companyId),
            deletedAt: null,
            prePurchaseOrderId: new Types.ObjectId(queryQuotationDto.prePurchaseOrderId),
          },
        },
        {
          $lookup: {
            from: 'companies',
            localField: 'companyId',
            foreignField: '_id',
            as: 'company',
          },
        },
        { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'suppliers',
            localField: 'supplierId',
            foreignField: '_id',
            as: 'supplier',
            pipeline: [{ $project: { _id: 1, name: 1, typePayment: 1, state: 1 } }],
          },
        },
        { $unwind: { path: '$supplier', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'pre_purchase_orders',
            localField: 'prePurchaseOrderId',
            foreignField: '_id',
            as: 'prePurchaseOrder',
            pipeline: [
              {
                $lookup: {
                  from: 'purchase_requests',
                  localField: 'purchaseRequestId',
                  foreignField: '_id',
                  as: 'purchaseRequest',
                  pipeline: [
                    {
                      $lookup: {
                        from: 'departments',
                        localField: 'department',
                        foreignField: '_id',
                        as: 'departmentInfo',
                      },
                    },
                    {
                      $unwind: {
                        path: '$departmentInfo',
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $project: {
                        _id: 1,
                        items: 1,
                        department: '$departmentInfo',
                      },
                    },
                  ],
                },
              },
              { $unwind: { path: '$purchaseRequest', preserveNullAndEmptyArrays: true } },
            ],
          },
        },
        { $unwind: { path: '$prePurchaseOrder', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'documents',
            localField: 'documentUrls',
            foreignField: '_id',
            as: 'documentUrls',
            pipeline: [
              {
                $lookup: {
                  from: 'documents',
                  localField: 'documentIds',
                  foreignField: '_id',
                  as: 'documentIds',
                  pipeline: [
                    {
                      $project: {
                        _id: 1,
                        name: 1,
                        description: 1,
                        link: 1,
                        size: 1,
                        isPinned: 1,
                        pinnedAt: 1,
                        createdAt: 1,
                        updatedAt: 1,
                      },
                    },
                  ],
                },
              },
              {
                $addFields: {
                  documentIds: {
                    $sortArray: {
                      input: '$documentIds',
                      sortBy: { isPinned: -1, pinnedAt: -1, createdAt: -1 },
                    },
                  },
                },
              },
            ],
          },
        },
        {
          $graphLookup: {
            from: 'documents',
            startWith: '$documentIds',
            connectFromField: 'documentIds',
            connectToField: '_id',
            as: 'documents',
            maxDepth: 3,
          },
        },
        { $unwind: { path: '$documents', preserveNullAndEmptyArrays: true } },
      ];

      if (search) {
        pipeline.push({
          $match: {
            $or: [
              { title: { $regex: search, $options: 'i' } },
              { 'supplier.name': { $regex: search, $options: 'i' } },
            ],
          },
        });
      }

      pipeline.push({
        $project: {
          _id: 1,
          title: 1,
          status: 1,
          createdAt: 1,
          items: 1,
          summary: 1,
          paymentTerms: 1,
          deliveryDate: 1,
          additionalAgreements: 1,
          observations: 1,
          documentUrls: 1,
          expirationDate: 1,
          rejectionReason: 1,
          rejectionDate: 1,
          rejectionBy: 1,
          approvalDate: 1,
          approvalBy: 1,
          taxStrategy: 1,
          globalTaxRate: 1,
          shippingCost: 1,
          globalDiscountPercentage: 1,
          serial: 1,
          'company._id': 1,
          'company.name': 1,
          'supplier._id': 1,
          'supplier.name': 1,
          'supplier.state': 1,
          'prePurchaseOrder._id': 1,
          'prePurchaseOrder.title': 1,
          'prePurchaseOrder.purchaseRequest.items': 1,
          'prePurchaseOrder.purchaseRequest._id': 1,
          'prePurchaseOrder.purchaseRequest.department': 1,
        },
      });

      pipeline.push({ $sort: { createdAt: -1 } });
      pipeline.push({ $skip: skip });
      pipeline.push({ $limit: limit });

      return pipeline;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
