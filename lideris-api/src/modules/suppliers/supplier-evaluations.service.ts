import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, FilterQuery, Types } from 'mongoose';
import { Evaluation, EvaluationDocument } from '@shared/schemas/evaluation.schema';
import {
  EvaluationTemplate,
  EvaluationTemplateDocument,
} from '@shared/schemas/evaluation-template.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { PurchaseOrder, PurchaseOrderDocument } from '@shared/schemas/purchase-order.schema';
import {
  EvaluatableEntityType,
  EvaluationType,
  EvaluationStatus,
} from '@shared/enum/evaluation.enum';
import { EvaluationCriterion } from '@shared/schemas/evaluation-criterion.schema';

import { SupplierEvaluationStatsDtoWithPagination } from './dtos/supplier-evaluation.dto';

@Injectable()
export class SupplierEvaluationsService {
  private readonly logger = new Logger(SupplierEvaluationsService.name);

  constructor(
    @InjectModel(Evaluation.name)
    private readonly evaluationModel: Model<EvaluationDocument>,
    @InjectModel(EvaluationTemplate.name)
    private readonly evaluationTemplateModel: Model<EvaluationTemplateDocument>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<SupplierDocument>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrderDocument>,
  ) {}

  /**
   * Get active evaluation template for suppliers
   */
  async getActiveTemplate(): Promise<EvaluationTemplate> {
    try {
      const template = await this.evaluationTemplateModel
        .findOne({
          applicableEntityType: EvaluatableEntityType.SUPPLIER,
          isActive: true,
        })
        .populate([
          {
            path: 'criteria',
            options: { lean: true, projection: { name: 1, description: 1, weight: 1 } },
          },
          // {
          //   path: 'createdBy',
          //   options: { lean: true, projection: { name: 1, lastName: 1, fullName: 1, email: 1 } },
          // },
        ])
        .lean();

      if (!template) {
        throw new NotFoundException('NO_ACTIVE_TEMPLATE_FOUND');
      }

      return template;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get current active evaluation for a supplier (if exists)
   */
  async getCurrentEvaluation(supplierId: string): Promise<Evaluation | null> {
    try {
      const evaluation = await this.evaluationModel
        .findOne({
          entityType: EvaluatableEntityType.SUPPLIER,
          entityId: new Types.ObjectId(supplierId),
          status: EvaluationStatus.ACTIVE,
        })
        .populate([
          {
            path: 'responses.criterionId',
            options: {
              lean: true,
              projection: { name: 1, description: 1, weight: 1, instructions: 1 },
            },
          },
          { path: 'templateId', options: { lean: true, projection: { name: 1, description: 1 } } },
          {
            path: 'evaluatedBy',
            options: { lean: true, projection: { name: 1, lastName: 1, fullName: 1, email: 1 } },
          },
        ])
        .sort({ createdAt: -1 })
        .lean();

      return evaluation;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Start a new evaluation for a supplier
   */
  async startEvaluation(
    supplierId: string,
    userId: string,
    companyId: string,
  ) /* : Promise<Evaluation>  */ {
    // try {
    //   // Verify supplier exists
    //   const supplier = await this.supplierModel.findById(supplierId);
    //   if (!supplier) {
    //     throw new NotFoundException('SUPPLIER_NOT_FOUND');
    //   }
    //   // Check if there's already an active evaluation
    //   const existingEvaluation = await this.getCurrentEvaluation(supplierId);
    //   if (existingEvaluation) {
    //     throw new BadRequestException('SUPPLIER_ALREADY_HAS_ACTIVE_EVALUATION');
    //   }
    //   // Get active template
    //   const template = await this.getActiveTemplate();
    //   // Create evaluation with empty responses
    //   const evaluation = new this.evaluationModel({
    //     entityType: EvaluatableEntityType.SUPPLIER,
    //     entityId: new Types.ObjectId(supplierId),
    //     templateId: (template as any)._id || (template as any).id,
    //     responses: [], // Empty responses to be filled later
    //     finalScore: 0,
    //     weightedAverage: 0,
    //     evaluatedBy: new Types.ObjectId(userId),
    //     companyId: new Types.ObjectId(purchaseOrder.companyId),
    //     status: EvaluationStatus.ACTIVE,
    //     evaluationType: EvaluationType.PERFORMANCE,
    //     evaluatedAt: new Date(),
    //     comments: `Evaluación iniciada para proveedor: ${supplier.name}`,
    //   });
    //   const savedEvaluation = await evaluation.save();
    //   return savedEvaluation;
    // } catch (error) {
    //   throw new HttpException(error, HttpStatus.BAD_REQUEST);
    // }
  }

  /**
   * Create evaluation for a specific purchase order
   */
  async createPurchaseOrderEvaluation(
    purchaseOrderId: string,
    supplierId: string,
    userId: string,
    // companyId: string,
    responses: any[],
    comments?: string,
  ): Promise<Evaluation> {
    try {
      const [purchaseOrder, supplier] = await Promise.all([
        this.purchaseOrderModel.findById(purchaseOrderId),
        this.supplierModel.findById(supplierId),
      ]);

      if (!purchaseOrder) {
        throw new NotFoundException(`PURCHASE_ORDER_NOT_FOUND`);
      }

      if (!supplier) {
        throw new NotFoundException(`SUPPLIER_NOT_FOUND`);
      }

      if (purchaseOrder.selectedSupplierId.toString() !== supplierId) {
        throw new BadRequestException(
          `SUPPLIER_ID_MISMATCH_ON_PURCHASE_ORDER: ${supplierId} != ${purchaseOrder.selectedSupplierId}`,
        );
      }

      const existingEvaluation = await this.evaluationModel.findOne({
        entityType: EvaluatableEntityType.SUPPLIER,
        entityId: new Types.ObjectId(supplierId),
        'metadata.purchaseOrderId': new Types.ObjectId(purchaseOrderId),
        status: EvaluationStatus.ACTIVE,
      });

      if (existingEvaluation) {
        throw new BadRequestException(
          `EVALUATION_ALREADY_EXISTS_FOR_PURCHASE_ORDER: ${purchaseOrderId}`,
        );
      }

      const template = await this.getActiveTemplate();

      await this.validateResponsesAgainstTemplate(responses, template.criteria as any[]);

      const finalScore = this.calculateSimpleAverage(responses);
      const weightedAverage = this.calculateWeightedAverage(responses, template.criteria as any[]);

      const templateCriteria = template.criteria as any[];
      const allCriteriaAnswered = templateCriteria.length === responses.length;
      const requiredCriteria = templateCriteria.filter((c) => c.required);
      const allRequiredAnswered = requiredCriteria.every((requiredCriterion) =>
        responses.some(
          (response) => response.criterionId.toString() === requiredCriterion._id.toString(),
        ),
      );

      const evaluation = new this.evaluationModel({
        entityType: EvaluatableEntityType.SUPPLIER,
        entityId: new Types.ObjectId(supplierId),
        templateId: (template as any)._id || (template as any).id,
        responses,
        finalScore,
        weightedAverage,
        evaluatedBy: new Types.ObjectId(userId),
        companyId: new Types.ObjectId(purchaseOrder.companyId),
        status:
          allCriteriaAnswered && allRequiredAnswered
            ? EvaluationStatus.COMPLETED
            : EvaluationStatus.ACTIVE,
        evaluationType: EvaluationType.PERFORMANCE,
        evaluatedAt: new Date(),
        comments: comments || `Evaluación por orden: ${purchaseOrderId}`,
        metadata: {
          purchaseOrderId: new Types.ObjectId(purchaseOrderId),
          purchaseOrderSerial: purchaseOrder.serial,
          orderDate: new Date(),
          totalAmount: purchaseOrder.totalAmount,
        },
      });

      const savedEvaluation = await evaluation.save();

      if (savedEvaluation.status === EvaluationStatus.COMPLETED) {
        await this.purchaseOrderModel.findByIdAndUpdate(purchaseOrderId, {
          wasEvaluated: true,
        });
      }

      this.logger.log(`Evaluation created for purchase order ${purchaseOrderId}`);

      return savedEvaluation;
    } catch (error) {
      this.logger.error(`Error creating PO evaluation: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Respond to a supplier evaluation (partial or complete)
   */
  async respondToEvaluation(
    evaluationId: string,
    responses: any[],
    userId: string,
    comments?: string,
  ): Promise<Evaluation> {
    try {
      const evaluation = await this.evaluationModel.findById(evaluationId);

      if (!evaluation) {
        throw new NotFoundException('EVALUATION_NOT_FOUND');
      }

      if (evaluation.status !== EvaluationStatus.ACTIVE) {
        throw new BadRequestException('EVALUATION_NOT_ACTIVE');
      }

      // Get template to validate responses
      const template = await this.evaluationTemplateModel
        .findById(evaluation.templateId)
        .populate('criteria');

      if (!template) {
        throw new NotFoundException('TEMPLATE_NOT_FOUND');
      }

      // Validate individual responses against template criteria
      await this.validatePartialResponses(responses, template.criteria as any[]);

      // Merge new responses with existing ones (update if exists, add if new)
      const existingResponses = evaluation.responses || [];
      const updatedResponses = this.mergeResponses(existingResponses, responses);

      // Check if all required criteria have been answered
      const requiredCriteria = (template.criteria as any[]).filter((c) => c.required);
      const allRequiredAnswered = requiredCriteria.every((requiredCriterion) =>
        updatedResponses.some((response) => {
          // Skip responses without criterionId
          if (!response.criterionId) {
            return false;
          }

          // Handle both cases: criterionId as object with _id or as string
          let responseCriterionId;

          if (typeof response.criterionId === 'object' && response.criterionId._id) {
            responseCriterionId = response.criterionId._id.toString();
          } else {
            responseCriterionId = response.criterionId.toString();
          }

          return responseCriterionId === requiredCriterion._id.toString();
        }),
      );

      // Calculate scores only if we have responses
      let finalScore = 0;
      let weightedAverage = 0;

      if (updatedResponses.length > 0) {
        finalScore = this.calculateSimpleAverage(updatedResponses);
        weightedAverage = this.calculateWeightedAverage(
          updatedResponses,
          template.criteria as any[],
        );
      }

      // Update evaluation
      evaluation.responses = updatedResponses;
      evaluation.finalScore = finalScore;
      evaluation.weightedAverage = weightedAverage;

      console.log('template.criteria.length', template.criteria.length);
      console.log('updatedResponses.length', updatedResponses.length);

      // Mark as completed only if all required criteria are answered
      if (allRequiredAnswered && updatedResponses.length === template.criteria.length) {
        evaluation.status = EvaluationStatus.COMPLETED;
        evaluation.evaluatedAt = new Date();
      }

      if (comments) {
        evaluation.comments = comments;
      }

      const updatedEvaluation = await evaluation.save();

      return updatedEvaluation;
    } catch (error) {
      console.log('error', error);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get all evaluations for a supplier
   */
  async getSupplierEvaluations(
    supplierId: string,
    options?: {
      limit?: number;
      skip?: number;
      status?: EvaluationStatus;
      purchaseOrderId?: string;
      purchaseOrderSerial?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{ evaluations: Evaluation[]; total: number }> {
    try {
      const { limit = 10, skip = 0 } = options;

      const query: FilterQuery<Evaluation> = {
        entityType: EvaluatableEntityType.SUPPLIER,
        entityId: new Types.ObjectId(supplierId),
      };

      // Añadir filtro por purchaseOrderId si se proporciona
      if (options?.purchaseOrderId) {
        query['metadata.purchaseOrderId'] = new Types.ObjectId(options.purchaseOrderId);
      }

      // Añadir filtro por purchaseOrderSerial si se proporciona
      if (options?.purchaseOrderSerial) {
        const normalizedSerial = options.purchaseOrderSerial.trim();

        query['metadata.purchaseOrderSerial'] = {
          $regex: new RegExp(`^${normalizedSerial}$`, 'i'),
        };
      }

      // Añadir filtro por rango de fechas
      if (options?.startDate || options?.endDate) {
        query.createdAt = {};
        if (options?.startDate) {
          query.createdAt.$gte = options.startDate;
        }
        if (options?.endDate) {
          query.createdAt.$lte = options.endDate;
        }
      }

      if (options?.status) {
        query.status = options.status;
      }

      const total = await this.evaluationModel.countDocuments(query);

      console.log('total', total);
      console.log('query', query);

      const evaluations = await this.evaluationModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate([
          {
            path: 'evaluatedBy',
            options: {
              lean: true,
              projection: { _id: 1, fullName: 1, name: 1, lastName: 1, email: 1 },
            },
          },
          {
            path: 'responses.criterionId',
            options: { lean: true, projection: { name: 1, description: 1, weight: 1 } },
          },
          {
            path: 'templateId',
            options: { lean: true, projection: { name: 1, description: 1, criteria: 1 } },
            populate: {
              path: 'criteria',
              model: EvaluationCriterion.name,
              options: { lean: true, projection: { name: 1, description: 1, weight: 1 } },
            },
          },
        ])
        .lean();

      console.log('evaluations', evaluations);

      return { evaluations, total };
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get supplier evaluation statistics with all evaluations paginated
   */
  async getSupplierStats(
    supplierId: string,
    options: SupplierEvaluationStatsDtoWithPagination,
  ): Promise<{
    totalEvaluations: number;
    averageScore: number;
    weightedAverage: number;
    lastEvaluationDate?: Date;
    currentEvaluation?: Evaluation;
    activeTemplate?: any;
    evaluations: Evaluation[];
    pagination: {
      total: number;
      totalPages: number;
    };
  }> {
    try {
      const {
        limit = 10,
        skip = 0,
        status,
        purchaseOrderId,
        purchaseOrderSerial,
        startDate,
        endDate,
      } = options;

      // Get total count first
      const { total } = await this.getSupplierEvaluations(supplierId, {
        limit,
        skip,
        status,
        purchaseOrderId,
        purchaseOrderSerial,
        startDate,
        endDate,
      });

      // Get paginated evaluations
      const { evaluations } = await this.getSupplierEvaluations(supplierId, {
        limit,
        skip,
        status,
        purchaseOrderId,
        purchaseOrderSerial,
        startDate,
        endDate,
      });

      const currentEvaluation = await this.getCurrentEvaluation(supplierId);

      const activeTemplate = await this.getActiveTemplate();

      if (evaluations.length === 0) {
        return {
          totalEvaluations: 0,
          averageScore: 0,
          weightedAverage: 0,
          currentEvaluation,
          activeTemplate,
          evaluations: [],
          pagination: {
            total: 0,
            totalPages: 0,
          },
        };
      }

      // Calculate statistics from paginated results (for performance with large datasets)
      const totalEvaluations = total;
      const averageScore =
        evaluations.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) /
        evaluations.length;
      const weightedAverage =
        evaluations.reduce((sum, evaluation) => sum + evaluation.weightedAverage, 0) /
        evaluations.length;

      const lastEvaluationDate = new Date(
        Math.max(...evaluations.map((evaluation) => evaluation.evaluatedAt?.getTime() || 0)),
      );

      // Calculate total pages based on total count and limit
      const totalPages = Math.ceil(total / limit);

      return {
        totalEvaluations,
        averageScore: Math.round(averageScore * 100) / 100,
        weightedAverage: Math.round(weightedAverage * 100) / 100,
        lastEvaluationDate,
        currentEvaluation,
        activeTemplate,
        evaluations,
        pagination: {
          total,
          totalPages,
        },
      };
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get supplier performance across purchase orders
   */
  async getSupplierPurchaseOrderPerformance(supplierId: string): Promise<{
    totalOrders: number;
    evaluatedOrders: number;
    averageScore: number;
    recentEvaluations: Evaluation[];
  }> {
    try {
      // Obtener total de órdenes de compra del proveedor
      const totalOrders = await this.purchaseOrderModel.countDocuments({
        selectedSupplierId: new Types.ObjectId(supplierId),
      });

      // Buscar evaluaciones con metadata de purchase order para este supplier
      const poEvaluations = await this.evaluationModel
        .find({
          entityType: EvaluatableEntityType.SUPPLIER,
          entityId: new Types.ObjectId(supplierId),
          'metadata.purchaseOrderId': { $exists: true },
          status: EvaluationStatus.ACTIVE,
        })
        .sort({ createdAt: -1 })
        .limit(1000)
        .exec();

      if (poEvaluations.length === 0) {
        return {
          totalOrders,
          evaluatedOrders: 0,
          averageScore: 0,
          recentEvaluations: [],
        };
      }

      const evaluatedOrders = poEvaluations.length;
      const averageScore =
        poEvaluations.reduce((sum, e) => sum + e.finalScore, 0) / evaluatedOrders;

      return {
        totalOrders,
        evaluatedOrders,
        averageScore: Math.round(averageScore * 100) / 100,
        recentEvaluations: poEvaluations.slice(-5),
      };
    } catch (error) {
      this.logger.error(`Error getting PO performance: ${error.message}`, error.stack);
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Calculate simple average of scores
   */
  private calculateSimpleAverage(responses: any[]): number {
    if (responses.length === 0) return 0;
    const total = responses.reduce((sum, response) => sum + response.score, 0);

    return Math.round((total / responses.length) * 100) / 100;
  }

  /**
   * Calculate weighted average of scores
   */
  private calculateWeightedAverage(responses: any[], criteria: any[]): number {
    if (responses.length === 0 || criteria.length === 0) return 0;

    let weightedSum = 0;
    let totalWeight = 0;

    for (const response of responses) {
      const criterion = criteria.find((c) => c._id.toString() === response.criterionId);

      if (criterion) {
        weightedSum += response.score * criterion.weight;
        totalWeight += criterion.weight;
      }
    }

    return totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) / 100 : 0;
  }

  /**
   * Validate responses against template criteria
   */
  private async validateResponsesAgainstTemplate(
    responses: any[],
    templateCriteria: any[],
  ): Promise<void> {
    const templateCriterionIds = templateCriteria.map((c) => c._id.toString());
    const responseCriterionIds = responses.map((r) => r.criterionId);

    // Check all required criteria are present
    const requiredCriteria = templateCriteria.filter((c) => c.required);
    const requiredIds = requiredCriteria.map((c) => c._id.toString());
    const missingRequired = requiredIds.filter((id) => !responseCriterionIds.includes(id));

    if (missingRequired.length > 0) {
      throw new BadRequestException(`MISSING_REQUIRED_CRITERIA: ${missingRequired.join(', ')}`);
    }

    // Check all responses have valid criteria
    for (const response of responses) {
      if (!templateCriterionIds.includes(response.criterionId)) {
        throw new BadRequestException(`INVALID_CRITERION_ID: ${response.criterionId}`);
      }

      if (response.score < 1 || response.score > 5) {
        throw new BadRequestException('SCORE_MUST_BE_BETWEEN_1_AND_5');
      }
    }
  }

  /**
   * Validate partial responses (don't require all criteria to be present)
   */
  private async validatePartialResponses(responses: any[], templateCriteria: any[]): Promise<void> {
    if (!responses || responses.length === 0) {
      throw new BadRequestException('NO_RESPONSES_PROVIDED');
    }

    const templateCriterionIds = templateCriteria.map((c) => c._id.toString());

    // Check all responses have valid criteria
    for (const response of responses) {
      // Validate criterionId exists
      if (!response.criterionId) {
        throw new BadRequestException('CRITERION_ID_REQUIRED');
      }

      // Extract criterionId from response (handle both object and string cases)
      let responseCriterionId;

      if (typeof response.criterionId === 'object' && response.criterionId._id) {
        responseCriterionId = response.criterionId._id.toString();
      } else {
        responseCriterionId = response.criterionId.toString();
      }

      if (!templateCriterionIds.includes(responseCriterionId)) {
        throw new BadRequestException(`INVALID_CRITERION_ID: ${responseCriterionId}`);
      }

      if (response.score < 1 || response.score > 5) {
        throw new BadRequestException('SCORE_MUST_BE_BETWEEN_1_AND_5');
      }
    }
  }

  /**
   * Merge new responses with existing ones (update if exists, add if new)
   */
  private mergeResponses(existingResponses: any[], newResponses: any[]): any[] {
    const merged = [...existingResponses];

    for (const newResponse of newResponses) {
      // Validate criterionId exists
      if (!newResponse.criterionId) {
        console.error('Response without criterionId found, skipping:', newResponse);
        continue; // Skip invalid responses
      }

      // Extract criterionId from new response (handle both object and string cases)
      let newCriterionId;

      if (typeof newResponse.criterionId === 'object' && newResponse.criterionId._id) {
        newCriterionId = newResponse.criterionId._id.toString();
      } else {
        newCriterionId = newResponse.criterionId.toString();
      }

      const existingIndex = merged.findIndex((existing) => {
        // Validate existing response has criterionId
        if (!existing.criterionId) {
          console.error('Existing response without criterionId found, skipping:', existing);

          return false;
        }

        // Extract criterionId from existing response (handle both object and string cases)
        let existingCriterionId;

        if (typeof existing.criterionId === 'object' && existing.criterionId._id) {
          existingCriterionId = existing.criterionId._id.toString();
        } else {
          existingCriterionId = existing.criterionId.toString();
        }

        return existingCriterionId === newCriterionId;
      });

      if (existingIndex >= 0) {
        // Update existing response
        merged[existingIndex] = newResponse;
        console.log(`Updated existing response for criterion: ${newCriterionId}`);
      } else {
        // Add new response
        merged.push(newResponse);
        console.log(`Added new response for criterion: ${newCriterionId}`);
      }
    }

    console.log(`Total responses after merge: ${merged.length}`);

    return merged;
  }
}
