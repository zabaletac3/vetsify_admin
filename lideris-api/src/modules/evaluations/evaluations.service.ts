import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, FilterQuery, Types } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Evaluation, EvaluationDocument } from '@shared/schemas/evaluation.schema';
import {
  EvaluationTemplate,
  EvaluationTemplateDocument,
} from '@shared/schemas/evaluation-template.schema';
import {
  EvaluationCriterion,
  EvaluationCriterionDocument,
} from '@shared/schemas/evaluation-criterion.schema';
import { CreateEvaluationDto } from '@shared/dtos/evaluations/create-evaluation.dto';
import { UpdateEvaluationDto } from '@shared/dtos/evaluations/update-evaluation.dto';
import {
  EvaluationFiltersDto,
  EvaluationStatsDto,
} from '@shared/dtos/evaluations/evaluation-stats.dto';
import { EvaluationStatus, EvaluationConstants } from '@shared/enum/evaluation.enum';

import { EvaluationsCalculatorService } from './evaluations-calculator.service';
import { EvaluationsAuditService } from './evaluations-audit.service';

@Injectable()
export class EvaluationsService {
  private readonly logger = new Logger(EvaluationsService.name);

  constructor(
    @InjectModel(Evaluation.name)
    private readonly evaluationModel: Model<EvaluationDocument>,
    @InjectModel(EvaluationTemplate.name)
    private readonly evaluationTemplateModel: Model<EvaluationTemplateDocument>,
    @InjectModel(EvaluationCriterion.name)
    private readonly evaluationCriterionModel: Model<EvaluationCriterionDocument>,
    private readonly calculatorService: EvaluationsCalculatorService,
    private readonly auditService: EvaluationsAuditService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create a new evaluation with automatic score calculation
   */
  async createEvaluation(createDto: CreateEvaluationDto, userId: string): Promise<Evaluation> {
    try {
      // Validate template exists and is active
      const template = await this.evaluationTemplateModel
        .findOne({
          _id: createDto.templateId,
          isActive: true,
          applicableEntityType: createDto.entityType,
        })
        .populate('criteria');

      if (!template) {
        throw new NotFoundException(
          `Active template not found for entity type ${createDto.entityType}`,
        );
      }

      // Validate all responses match template criteria
      await this.validateResponsesAgainstTemplate(createDto.responses, template.criteria as any[]);

      // Calculate scores
      const finalScore = this.calculateSimpleAverage(createDto.responses);
      const weightedAverage = await this.calculatorService.calculateWeightedAverage(
        createDto.responses,
        template.criteria as any[],
      );

      // Create evaluation
      const evaluation = new this.evaluationModel({
        ...createDto,
        finalScore,
        weightedAverage,
        evaluatedBy: userId,
        status: EvaluationStatus.ACTIVE,
        evaluatedAt: createDto.evaluatedAt || new Date(),
      });

      const savedEvaluation = await evaluation.save();

      // Log creation in audit
      await this.auditService.logChange(
        savedEvaluation._id.toString(),
        'CREATED' as any,
        userId,
        null,
        savedEvaluation.toObject(),
      );

      // Emit events
      this.eventEmitter.emit('evaluation.created', {
        evaluation: savedEvaluation,
        entityType: createDto.entityType,
        entityId: createDto.entityId,
      });

      this.logger.log(
        `Evaluation created successfully for ${createDto.entityType}:${createDto.entityId}`,
      );

      return savedEvaluation;
    } catch (error) {
      this.logger.error(`Error creating evaluation: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update an existing evaluation with audit trail
   */
  async updateEvaluation(
    id: string,
    updateDto: UpdateEvaluationDto,
    userId: string,
  ): Promise<Evaluation> {
    try {
      const existingEvaluation = await this.evaluationModel.findById(id);

      if (!existingEvaluation) {
        throw new NotFoundException(`Evaluation with ID ${id} not found`);
      }

      // Store previous values for audit
      const previousValues = existingEvaluation.toObject();

      // Recalculate scores if responses are updated
      let finalScore = existingEvaluation.finalScore;
      let weightedAverage = existingEvaluation.weightedAverage;

      if (updateDto.responses) {
        // Get template for weight calculation
        const template = await this.evaluationTemplateModel
          .findById(existingEvaluation.templateId)
          .populate('criteria');

        if (!template) {
          throw new NotFoundException('Template not found for score recalculation');
        }

        finalScore = this.calculateSimpleAverage(updateDto.responses);
        weightedAverage = await this.calculatorService.calculateWeightedAverage(
          updateDto.responses,
          template.criteria as any[],
        );
      }

      // Update evaluation
      const updatedEvaluation = await this.evaluationModel.findByIdAndUpdate(
        id,
        {
          ...updateDto,
          finalScore,
          weightedAverage,
          $set: { responses: updateDto.responses },
        },
        { new: true },
      );

      // Log update in audit
      await this.auditService.logChange(
        id,
        'UPDATED' as any,
        userId,
        previousValues,
        updatedEvaluation.toObject(),
        updateDto.updateReason,
      );

      // Emit events
      this.eventEmitter.emit('evaluation.updated', {
        evaluation: updatedEvaluation,
        previousValues,
        entityType: existingEvaluation.entityType,
        entityId: existingEvaluation.entityId,
      });

      this.logger.log(`Evaluation ${id} updated successfully`);

      return updatedEvaluation;
    } catch (error) {
      this.logger.error(`Error updating evaluation ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get evaluations for a specific entity
   */
  async getEntityEvaluations(
    entityType: string,
    entityId: string,
    filters?: EvaluationFiltersDto,
  ): Promise<{ evaluations: Evaluation[]; total: number }> {
    try {
      const query: FilterQuery<Evaluation> = {
        entityType,
        entityId: new Types.ObjectId(entityId),
        status: EvaluationStatus.ACTIVE,
      };

      // Apply filters
      if (filters?.evaluationType) {
        query.evaluationType = filters.evaluationType;
      }

      if (filters?.minScore !== undefined) {
        query.finalScore = { $gte: filters.minScore };
      }

      if (filters?.maxScore !== undefined) {
        query.finalScore = {
          ...query.finalScore,
          $lte: filters.maxScore,
        };
      }

      if (filters?.evaluatorId) {
        query.evaluatedBy = new Types.ObjectId(filters.evaluatorId);
      }

      if (filters?.startDate || filters?.endDate) {
        query.evaluatedAt = {};
        if (filters.startDate) {
          query.evaluatedAt.$gte = filters.startDate;
        }
        if (filters.endDate) {
          query.evaluatedAt.$lte = filters.endDate;
        }
      }

      const total = await this.evaluationModel.countDocuments(query);

      const evaluations = await this.evaluationModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(filters?.skip || 0)
        .limit(filters?.limit || 10)
        .populate([
          { path: 'evaluatedBy', select: 'name email' },
          { path: 'responses.criterionId', select: 'name description weight' },
        ])
        .exec();

      return { evaluations, total };
    } catch (error) {
      this.logger.error(
        `Error getting evaluations for ${entityType}:${entityId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get evaluation statistics for an entity
   */
  async getEntityEvaluationStats(
    entityType: string,
    entityId: string,
  ): Promise<EvaluationStatsDto> {
    try {
      const { evaluations } = await this.getEntityEvaluations(
        entityType,
        entityId,
        { limit: 1000 }, // Get all for stats
      );

      if (evaluations.length === 0) {
        return {
          totalEvaluations: 0,
          averageScore: 0,
          weightedAverage: 0,
        };
      }

      const totalEvaluations = evaluations.length;
      const averageScore =
        evaluations.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) / totalEvaluations;
      const weightedAverage =
        evaluations.reduce((sum, evaluation) => sum + evaluation.weightedAverage, 0) /
        totalEvaluations;

      const lastEvaluationDate = new Date(
        Math.max(...evaluations.map((evaluation) => evaluation.evaluatedAt?.getTime() || 0)),
      );

      return {
        totalEvaluations,
        averageScore: Math.round(averageScore * 100) / 100,
        weightedAverage: Math.round(weightedAverage * 100) / 100,
        lastEvaluationDate,
        evaluationTrend: this.calculateTrend(evaluations as EvaluationDocument[]),
        criteriaBreakdown: await this.calculateCriteriaBreakdown(evaluations),
      };
    } catch (error) {
      this.logger.error(
        `Error getting evaluation stats for ${entityType}:${entityId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Soft delete an evaluation
   */
  async deleteEvaluation(id: string, userId: string, reason?: string): Promise<void> {
    try {
      const evaluation = await this.evaluationModel.findById(id);

      if (!evaluation) {
        throw new NotFoundException(`Evaluation with ID ${id} not found`);
      }

      await this.evaluationModel.findByIdAndUpdate(id, {
        status: EvaluationStatus.DELETED,
        archivedAt: new Date(),
        archiveReason: reason || 'Deleted by user',
      });

      // Log deletion in audit
      await this.auditService.logChange(
        id,
        'DELETED' as any,
        userId,
        evaluation.toObject(),
        null,
        reason,
      );

      // Emit events
      this.eventEmitter.emit('evaluation.deleted', {
        evaluation,
        entityType: evaluation.entityType,
        entityId: evaluation.entityId,
        reason,
      });

      this.logger.log(`Evaluation ${id} soft deleted successfully`);
    } catch (error) {
      this.logger.error(`Error deleting evaluation ${id}: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Helper method to calculate simple average
   */
  private calculateSimpleAverage(responses: any[]): number {
    if (responses.length === 0) return 0;
    const total = responses.reduce((sum, response) => sum + response.score, 0);

    return Math.round((total / responses.length) * 100) / 100;
  }

  /**
   * Validate that responses match template criteria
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
      throw new BadRequestException(`Missing required criteria: ${missingRequired.join(', ')}`);
    }

    // Check all responses have valid criteria
    for (const response of responses) {
      if (!templateCriterionIds.includes(response.criterionId)) {
        throw new BadRequestException(`Invalid criterion ID: ${response.criterionId}`);
      }

      if (
        response.score < EvaluationConstants.MIN_SCORE ||
        response.score > EvaluationConstants.MAX_SCORE
      ) {
        throw new BadRequestException(
          `Score must be between ${EvaluationConstants.MIN_SCORE} and ${EvaluationConstants.MAX_SCORE}`,
        );
      }
    }
  }

  /**
   * Calculate evaluation trend based on recent evaluations
   */
  private calculateTrend(evaluations: EvaluationDocument[]): 'improving' | 'declining' | 'stable' {
    if (evaluations.length < 3) return 'stable';

    // Sort by date
    const sortedEvaluations = evaluations.sort(
      (a, b) => (a.evaluatedAt?.getTime() || 0) - (b.evaluatedAt?.getTime() || 0),
    );

    // Compare first third with last third
    const firstThird = sortedEvaluations.slice(0, Math.floor(sortedEvaluations.length / 3));
    const lastThird = sortedEvaluations.slice(-Math.floor(sortedEvaluations.length / 3));

    const firstAvg =
      firstThird.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) / firstThird.length;
    const lastAvg =
      lastThird.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) / lastThird.length;

    const difference = lastAvg - firstAvg;

    if (difference > 0.3) return 'improving';
    if (difference < -0.3) return 'declining';

    return 'stable';
  }

  /**
   * Calculate breakdown by criteria
   */
  private async calculateCriteriaBreakdown(evaluations: Evaluation[]): Promise<any[]> {
    const criteriaMap = new Map();

    for (const evaluation of evaluations) {
      for (const response of evaluation.responses) {
        const criterionId = response.criterionId.toString();

        if (!criteriaMap.has(criterionId)) {
          criteriaMap.set(criterionId, {
            criterionId,
            scores: [],
            criterionName: '',
          });
        }

        const criterion = criteriaMap.get(criterionId);

        criterion.scores.push(response.score);
      }
    }

    // Get criteria names
    const criterionIds = Array.from(criteriaMap.keys());
    const criteria = await this.evaluationCriterionModel
      .find({ _id: { $in: criterionIds } })
      .select('name');

    const breakdown = [];

    for (const [criterionId, data] of criteriaMap) {
      const criterionInfo = criteria.find((c) => c._id.toString() === criterionId);
      const scores = (data as any).scores;

      breakdown.push({
        criterionName: criterionInfo?.name || 'Unknown',
        average:
          Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 100) / 100,
        trend: 0, // TODO: Implement trend calculation per criterion
        evaluationCount: scores.length,
      });
    }

    return breakdown;
  }
}
