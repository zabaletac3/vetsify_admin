import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  EvaluationCriterion,
  EvaluationCriterionDocument,
} from '@shared/schemas/evaluation-criterion.schema';
import {
  EvaluationTemplate,
  EvaluationTemplateDocument,
} from '@shared/schemas/evaluation-template.schema';
import { EvaluationConstants } from '@shared/enum/evaluation.enum';
import { Evaluation, EvaluationDocument } from '@shared/schemas/evaluation.schema';

@Injectable()
export class EvaluationsCalculatorService {
  private readonly logger = new Logger(EvaluationsCalculatorService.name);

  constructor(
    @InjectModel(Evaluation.name)
    private readonly evaluationModel: Model<EvaluationDocument>,
    @InjectModel(EvaluationCriterion.name)
    private readonly evaluationCriterionModel: Model<EvaluationCriterionDocument>,
    @InjectModel(EvaluationTemplate.name)
    private readonly evaluationTemplateModel: Model<EvaluationTemplateDocument>,
  ) {}

  /**
   * Calculate weighted average for evaluation responses
   */
  async calculateWeightedAverage(
    responses: any[],
    criteria: EvaluationCriterionDocument[],
  ): Promise<number> {
    try {
      let totalWeightedScore = 0;
      let totalWeight = 0;

      for (const response of responses) {
        const criterion = criteria.find(
          (criterion) => criterion._id.toString() === response.criterionId,
        );

        if (!criterion) {
          this.logger.warn(`Criterion not found for response: ${response.criterionId}`);
          continue;
        }

        // Normalize score to percentage (1-5 scale to 0-100 scale)
        const normalizedScore =
          ((response.score - EvaluationConstants.MIN_SCORE) /
            (EvaluationConstants.MAX_SCORE - EvaluationConstants.MIN_SCORE)) *
          100;

        totalWeightedScore += normalizedScore * (criterion.weight / 100);
        totalWeight += criterion.weight;
      }

      if (totalWeight === 0) {
        this.logger.warn('Total weight is zero, returning default score');

        return EvaluationConstants.MIN_SCORE;
      }

      // Convert back to 1-5 scale
      const weightedPercentage = totalWeightedScore;
      const weightedScore =
        (weightedPercentage / 100) *
          (EvaluationConstants.MAX_SCORE - EvaluationConstants.MIN_SCORE) +
        EvaluationConstants.MIN_SCORE;

      const finalScore =
        Math.round(
          Math.min(
            Math.max(weightedScore, EvaluationConstants.MIN_SCORE),
            EvaluationConstants.MAX_SCORE,
          ) * 100,
        ) / 100;

      this.logger.debug(`Weighted calculation: total=${totalWeight}, score=${finalScore}`);

      return finalScore;
    } catch (error) {
      this.logger.error(`Error calculating weighted average: ${error.message}`, error.stack);

      return EvaluationConstants.MIN_SCORE;
    }
  }

  /**
   * Update entity average scores after evaluation changes
   */
  async updateEntityAverage(entityType: string, entityId: string): Promise<void> {
    try {
      const evaluations = await this.evaluationModel
        .find({
          entityType,
          entityId: new Types.ObjectId(entityId),
          status: 'active',
        })
        .select('finalScore weightedAverage createdAt');

      if (evaluations.length === 0) {
        this.logger.debug(`No active evaluations found for ${entityType}:${entityId}`);

        return;
      }

      const totalEvaluations = evaluations.length;
      const averageScore =
        evaluations.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) / totalEvaluations;
      const weightedAverage =
        evaluations.reduce((sum, evaluation) => sum + evaluation.weightedAverage, 0) /
        totalEvaluations;

      const lastEvaluatedAt = new Date(
        Math.max(...evaluations.map((evaluation) => evaluation.evaluatedAt?.getTime() || 0)),
      );

      // Update entity with new averages
      await this.updateEntityScores(entityType, entityId, {
        averageRating: Math.round(averageScore * 100) / 100,
        weightedAverageScore: Math.round(weightedAverage * 100) / 100,
        totalEvaluations,
        lastEvaluatedAt,
      });

      this.logger.log(
        `Updated averages for ${entityType}:${entityId} - Avg: ${averageScore}, Weighted: ${weightedAverage}`,
      );
    } catch (error) {
      this.logger.error(
        `Error updating entity averages for ${entityType}:${entityId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get comprehensive evaluation statistics for an entity
   */
  async getAdvancedStats(
    entityType: string,
    entityId: string,
    filters?: {
      startDate?: Date;
      endDate?: Date;
      evaluationType?: string;
    },
  ): Promise<any> {
    try {
      const query: any = {
        entityType,
        entityId: new Types.ObjectId(entityId),
        status: 'active',
      };

      if (filters?.startDate || filters?.endDate) {
        query.evaluatedAt = {};
        if (filters.startDate) {
          query.evaluatedAt.$gte = filters.startDate;
        }
        if (filters.endDate) {
          query.evaluatedAt.$lte = filters.endDate;
        }
      }

      if (filters?.evaluationType) {
        query.evaluationType = filters.evaluationType;
      }

      const evaluations = await this.evaluationModel
        .find(query)
        .sort({ evaluatedAt: 1 }) // Sort by date for trend analysis
        .populate('responses.criterionId');

      if (evaluations.length === 0) {
        return this.getEmptyStats();
      }

      const basicStats = this.calculateBasicStats(evaluations);
      const trendAnalysis = this.calculateTrendAnalysis(evaluations);
      const distributionAnalysis = this.calculateScoreDistribution(evaluations);
      const criteriaAnalysis = await this.calculateCriteriaStats(evaluations);

      return {
        ...basicStats,
        ...trendAnalysis,
        ...distributionAnalysis,
        criteriaAnalysis,
        evaluationPeriod: {
          startDate: new Date(Math.min(...evaluations.map((e) => e.evaluatedAt.getTime()))),
          endDate: new Date(Math.max(...evaluations.map((e) => e.evaluatedAt.getTime()))),
        },
      };
    } catch (error) {
      this.logger.error(
        `Error getting advanced stats for ${entityType}:${entityId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Recalculate all entity averages when templates change
   */
  async recalculateEntityAverages(entityType: string, entityId: string): Promise<void> {
    try {
      const evaluations = await this.evaluationModel
        .find({
          entityType,
          entityId: new Types.ObjectId(entityId),
          status: 'active',
        })
        .populate('templateId');

      for (const evaluation of evaluations) {
        const template = evaluation.templateId as any;

        if (template && template.criteria) {
          const newWeightedAverage = await this.calculateWeightedAverage(
            evaluation.responses,
            template.criteria,
          );

          if (Math.abs(newWeightedAverage - evaluation.weightedAverage) > 0.01) {
            await this.evaluationModel.findByIdAndUpdate(evaluation._id, {
              weightedAverage: newWeightedAverage,
            });

            this.logger.debug(
              `Recalculated evaluation ${evaluation._id}: ${evaluation.weightedAverage} -> ${newWeightedAverage}`,
            );
          }
        }
      }

      // Update entity totals after recalculation
      await this.updateEntityAverage(entityType, entityId);

      this.logger.log(`Recalculated all evaluations for ${entityType}:${entityId}`);
    } catch (error) {
      this.logger.error(`Error recalculating entity averages: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Update entity scores (polymorphic - works with different entity types)
   */
  private async updateEntityScores(
    entityType: string,
    entityId: string,
    scores: {
      averageRating: number;
      weightedAverageScore: number;
      totalEvaluations: number;
      lastEvaluatedAt: Date;
    },
  ): Promise<void> {
    try {
      // Dynamic model selection based on entity type
      let Model: Model<any>;

      switch (entityType) {
        case 'Supplier':
          const { Supplier } = await import('@shared/schemas/supplier/supplier.schema');

          Model = this.evaluationModel.db.model(Supplier.name);
          break;
        case 'User':
          const { User } = await import('@shared/schemas/user.schema');

          Model = this.evaluationModel.db.model(User.name);
          break;
        case 'Product':
          const { Product } = await import('@shared/schemas/product.schema');

          Model = this.evaluationModel.db.model(Product.name);
          break;
        case 'Service':
          const { Service } = await import('@shared/schemas/service.schema');

          Model = this.evaluationModel.db.model(Service.name);
          break;
        default:
          this.logger.warn(`Unknown entity type for score update: ${entityType}`);

          return;
      }

      await Model.findByIdAndUpdate(entityId, {
        $set: {
          averageRating: scores.averageRating,
          weightedAverageScore: scores.weightedAverageScore,
          totalEvaluations: scores.totalEvaluations,
          lastEvaluatedAt: scores.lastEvaluatedAt,
        },
        $addToSet: {
          evaluationIds: new Types.ObjectId(entityId),
        },
      });
    } catch (error) {
      this.logger.error(`Error updating entity scores: ${error.message}`, error.stack);
    }
  }

  /**
   * Calculate basic statistics
   */
  private calculateBasicStats(evaluations: Evaluation[]) {
    const totalEvaluations = evaluations.length;
    const scores = evaluations.map((e) => e.finalScore);
    const weightedScores = evaluations.map((e) => e.weightedAverage);

    const averageScore = scores.reduce((sum, score) => sum + score, 0) / totalEvaluations;
    const weightedAverage =
      weightedScores.reduce((sum, score) => sum + score, 0) / totalEvaluations;

    scores.sort((a, b) => a - b);
    const median =
      totalEvaluations % 2 === 0
        ? (scores[totalEvaluations / 2 - 1] + scores[totalEvaluations / 2]) / 2
        : scores[Math.floor(totalEvaluations / 2)];

    return {
      totalEvaluations,
      averageScore: Math.round(averageScore * 100) / 100,
      weightedAverage: Math.round(weightedAverage * 100) / 100,
      medianScore: Math.round(median * 100) / 100,
      minScore: Math.min(...scores),
      maxScore: Math.max(...scores),
    };
  }

  /**
   * Calculate trend analysis
   */
  private calculateTrendAnalysis(evaluations: Evaluation[]) {
    if (evaluations.length < 3) {
      return { trend: 'stable', trendValue: 0 };
    }

    const firstHalf = evaluations.slice(0, Math.floor(evaluations.length / 2));
    const secondHalf = evaluations.slice(Math.floor(evaluations.length / 2));

    const firstAvg = firstHalf.reduce((sum, e) => sum + e.finalScore, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, e) => sum + e.finalScore, 0) / secondHalf.length;

    const trendValue = Math.round((secondAvg - firstAvg) * 100) / 100;
    let trend: 'improving' | 'declining' | 'stable';

    if (trendValue > 0.3) {
      trend = 'improving';
    } else if (trendValue < -0.3) {
      trend = 'declining';
    } else {
      trend = 'stable';
    }

    return { trend, trendValue };
  }

  /**
   * Calculate score distribution
   */
  private calculateScoreDistribution(evaluations: Evaluation[]) {
    const distribution = {
      excellent: 0, // 4.5-5.0
      good: 0, // 3.5-4.4
      average: 0, // 2.5-3.4
      poor: 0, // 1.5-2.4
      veryPoor: 0, // 1.0-1.4
    };

    evaluations.forEach((evaluation) => {
      const score = evaluation.finalScore;

      if (score >= 4.5) distribution.excellent++;
      else if (score >= 3.5) distribution.good++;
      else if (score >= 2.5) distribution.average++;
      else if (score >= 1.5) distribution.poor++;
      else distribution.veryPoor++;
    });

    return {
      distribution,
      percentages: {
        excellent: Math.round((distribution.excellent / evaluations.length) * 100),
        good: Math.round((distribution.good / evaluations.length) * 100),
        average: Math.round((distribution.average / evaluations.length) * 100),
        poor: Math.round((distribution.poor / evaluations.length) * 100),
        veryPoor: Math.round((distribution.veryPoor / evaluations.length) * 100),
      },
    };
  }

  /**
   * Calculate statistics per criterion
   */
  private async calculateCriteriaStats(evaluations: Evaluation[]) {
    const criteriaMap = new Map<
      string,
      {
        scores: number[];
        responses: any[];
        name: string;
      }
    >();

    // Group all responses by criterion
    for (const evaluation of evaluations) {
      for (const response of evaluation.responses) {
        const criterionId = response.criterionId.toString();

        if (!criteriaMap.has(criterionId)) {
          criteriaMap.set(criterionId, {
            scores: [],
            responses: [],
            name: '',
          });
        }

        const criterion = criteriaMap.get(criterionId)!;

        criterion.scores.push(response.score);
        criterion.responses.push(response);
      }
    }

    // Get criterion names and calculate stats
    const criterionIds = Array.from(criteriaMap.keys());
    const criteria = await this.evaluationCriterionModel
      .find({ _id: { $in: criterionIds } })
      .select('name description weight');

    const criteriaStats = [];

    for (const [criterionId, data] of criteriaMap) {
      const criterionInfo = criteria.find((c) => c._id.toString() === criterionId);
      const scores = data.scores;

      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      const sortedScores = [...scores].sort((a, b) => a - b);
      const median =
        scores.length % 2 === 0
          ? (sortedScores[scores.length / 2 - 1] + sortedScores[scores.length / 2]) / 2
          : sortedScores[Math.floor(scores.length / 2)];

      criteriaStats.push({
        criterionId,
        name: criterionInfo?.name || 'Unknown',
        description: criterionInfo?.description || '',
        weight: criterionInfo?.weight || 0,
        average: Math.round(average * 100) / 100,
        median: Math.round(median * 100) / 100,
        min: Math.min(...scores),
        max: Math.max(...scores),
        responseCount: scores.length,
        standardDeviation: this.calculateStandardDeviation(scores, average),
      });
    }

    return criteriaStats.sort((a, b) => b.weight - a.weight);
  }

  /**
   * Calculate standard deviation
   */
  private calculateStandardDeviation(scores: number[], mean: number): number {
    const squaredDifferences = scores.map((score) => Math.pow(score - mean, 2));
    const variance = squaredDifferences.reduce((sum, diff) => sum + diff, 0) / scores.length;

    return Math.round(Math.sqrt(variance) * 100) / 100;
  }

  /**
   * Get empty stats object
   */
  private getEmptyStats() {
    return {
      totalEvaluations: 0,
      averageScore: 0,
      weightedAverage: 0,
      medianScore: 0,
      minScore: 0,
      maxScore: 0,
      trend: 'stable',
      trendValue: 0,
      distribution: {
        excellent: 0,
        good: 0,
        average: 0,
        poor: 0,
        veryPoor: 0,
      },
      percentages: {
        excellent: 0,
        good: 0,
        average: 0,
        poor: 0,
        veryPoor: 0,
      },
      criteriaAnalysis: [],
    };
  }
}
