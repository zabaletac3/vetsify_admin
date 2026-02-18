import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, Document } from 'mongoose';
import { Evaluation, EvaluationDocument } from '@shared/schemas/evaluation.schema';
import { Supplier, SupplierDocument } from '@shared/schemas/supplier/supplier.schema';
import { EvaluatableEntityType } from '@shared/enum/evaluation.enum';

@Injectable()
export class EvaluationsEventsService {
  private readonly logger = new Logger(EvaluationsEventsService.name);

  constructor(
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
  ) {}

  /**
   * Handle evaluation created event
   */
  @OnEvent('evaluation.created')
  async handleEvaluationCreated(payload: {
    evaluation: EvaluationDocument;
    entityType: string;
    entityId: string;
  }) {
    try {
      const { evaluation, entityType, entityId } = payload;

      // Only handle supplier evaluations
      if (entityType !== EvaluatableEntityType.SUPPLIER) {
        return;
      }

      this.logger.log(
        `Processing supplier evaluation created: supplierId=${entityId}, evaluationId=${evaluation.id}`,
      );

      // Update supplier evaluation metrics
      await this.updateSupplierEvaluationMetrics(entityId, evaluation);

      // Send notifications if needed
      await this.sendSupplierEvaluationNotifications(evaluation, entityId);

      // Trigger any additional supplier-specific logic
      await this.processSupplierEvaluationCreated(evaluation, entityId);
    } catch (error) {
      this.logger.error(
        `Error handling supplier evaluation created: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handle evaluation updated event
   */
  @OnEvent('evaluation.updated')
  async handleEvaluationUpdated(payload: {
    evaluation: EvaluationDocument;
    previousValues: any;
    entityType: string;
    entityId: string;
  }) {
    try {
      const { evaluation, previousValues, entityType, entityId } = payload;

      // Only handle supplier evaluations
      if (entityType !== EvaluatableEntityType.SUPPLIER) {
        return;
      }

      this.logger.log(
        `Processing supplier evaluation updated: supplierId=${entityId}, evaluationId=${evaluation.id}`,
      );

      // Recalculate supplier metrics if scores changed
      if (
        previousValues.finalScore !== evaluation.finalScore ||
        previousValues.weightedAverage !== evaluation.weightedAverage
      ) {
        await this.recalculateSupplierMetrics(entityId);
      }

      // Handle specific supplier evaluation update logic
      await this.processSupplierEvaluationUpdated(evaluation, previousValues, entityId);
    } catch (error) {
      this.logger.error(
        `Error handling supplier evaluation updated: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handle evaluation deleted event
   */
  @OnEvent('evaluation.deleted')
  async handleEvaluationDeleted(payload: {
    evaluation: EvaluationDocument;
    entityType: string;
    entityId: string;
    reason?: string;
  }) {
    try {
      const { evaluation, entityType, entityId, reason } = payload;

      // Only handle supplier evaluations
      if (entityType !== EvaluatableEntityType.SUPPLIER) {
        return;
      }

      this.logger.log(
        `Processing supplier evaluation deleted: supplierId=${entityId}, evaluationId=${evaluation.id}, reason=${reason}`,
      );

      // Remove evaluation from supplier's evaluation list
      await this.removeEvaluationFromSupplier(entityId, evaluation.id);

      // Recalculate supplier metrics
      await this.recalculateSupplierMetrics(entityId);

      // Handle supplier-specific deletion logic
      await this.processSupplierEvaluationDeleted(evaluation, entityId, reason);
    } catch (error) {
      this.logger.error(
        `Error handling supplier evaluation deleted: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Update supplier evaluation metrics
   */
  private async updateSupplierEvaluationMetrics(
    supplierId: string,
    evaluation: EvaluationDocument,
  ): Promise<void> {
    try {
      await this.supplierModel.findByIdAndUpdate(supplierId, {
        $set: {
          averageRating: evaluation.finalScore,
          weightedAverageScore: evaluation.weightedAverage,
          lastEvaluatedAt: evaluation.evaluatedAt || new Date(),
        },
        $inc: { totalEvaluations: 1 },
        $addToSet: { evaluationIds: evaluation._id },
      });

      this.logger.debug(`Updated supplier ${supplierId} evaluation metrics`);
    } catch (error) {
      this.logger.error(
        `Error updating supplier evaluation metrics: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Recalculate all supplier metrics from scratch
   */
  private async recalculateSupplierMetrics(supplierId: string): Promise<void> {
    try {
      const { Evaluation } = await import('@shared/schemas/evaluation.schema');
      const EvaluationModel = this.supplierModel.db.model(Evaluation.name);

      const evaluations = await EvaluationModel.find({
        entityType: EvaluatableEntityType.SUPPLIER,
        entityId: new Types.ObjectId(supplierId),
        status: 'active',
      }).select('finalScore weightedAverage evaluatedAt createdAt');

      if (evaluations.length === 0) {
        // Reset metrics if no evaluations exist
        await this.supplierModel.findByIdAndUpdate(supplierId, {
          $set: {
            averageRating: 0,
            weightedAverageScore: 0,
            totalEvaluations: 0,
            lastEvaluatedAt: undefined,
            evaluationIds: [],
          },
        });

        return;
      }

      const totalEvaluations = evaluations.length;
      const averageScore =
        evaluations.reduce((sum, evaluation) => sum + evaluation.finalScore, 0) / totalEvaluations;
      const weightedAverage =
        evaluations.reduce((sum, evaluation) => sum + evaluation.weightedAverage, 0) /
        totalEvaluations;

      const lastEvaluatedAt = new Date(
        Math.max(
          ...evaluations.map((evaluation) => (evaluation.evaluatedAt || new Date()).getTime()),
        ),
      );

      await this.supplierModel.findByIdAndUpdate(supplierId, {
        $set: {
          averageRating: Math.round(averageScore * 100) / 100,
          weightedAverageScore: Math.round(weightedAverage * 100) / 100,
          totalEvaluations,
          lastEvaluatedAt,
          evaluationIds: evaluations.map((evaluation) => evaluation._id),
        },
      });

      this.logger.debug(`Recalculated metrics for supplier ${supplierId}`);
    } catch (error) {
      this.logger.error(`Error recalculating supplier metrics: ${error.message}`, error.stack);
    }
  }

  /**
   * Remove evaluation from supplier's evaluation list
   */
  private async removeEvaluationFromSupplier(
    supplierId: string,
    evaluationId: string,
  ): Promise<void> {
    try {
      await this.supplierModel.findByIdAndUpdate(supplierId, {
        $pull: { evaluationIds: new Types.ObjectId(evaluationId) },
      });

      this.logger.debug(`Removed evaluation ${evaluationId} from supplier ${supplierId}`);
    } catch (error) {
      this.logger.error(`Error removing evaluation from supplier: ${error.message}`, error.stack);
    }
  }

  /**
   * Send notifications for supplier evaluation
   */
  private async sendSupplierEvaluationNotifications(
    evaluation: EvaluationDocument,
    supplierId: string,
  ): Promise<void> {
    try {
      // This could integrate with the existing notification system
      // For now, just log the action
      this.logger.log(
        `Would send notification for supplier evaluation: supplier=${supplierId}, score=${evaluation.finalScore}`,
      );

      // Future implementation could include:
      // - Notify supplier managers about low ratings
      // - Notify relevant users about new evaluations
      // - Send automated responses based on scores
    } catch (error) {
      this.logger.error(
        `Error sending supplier evaluation notifications: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Process supplier-specific logic when evaluation is created
   */
  private async processSupplierEvaluationCreated(
    evaluation: EvaluationDocument,
    supplierId: string,
  ): Promise<void> {
    try {
      // Check if supplier should be flagged for review based on low ratings
      if (evaluation.finalScore <= 2.0) {
        await this.flagSupplierForReview(supplierId, evaluation.finalScore);
      }

      // Update supplier performance categorization
      await this.updateSupplierPerformanceCategory(supplierId, evaluation.finalScore);

      this.logger.debug(`Processed supplier evaluation created logic for supplier ${supplierId}`);
    } catch (error) {
      this.logger.error(
        `Error processing supplier evaluation created: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Process supplier-specific logic when evaluation is updated
   */
  private async processSupplierEvaluationUpdated(
    evaluation: EvaluationDocument,
    previousValues: any,
    supplierId: string,
  ): Promise<void> {
    try {
      // Check if significant score change requires review
      const scoreDifference = Math.abs(evaluation.finalScore - previousValues.finalScore);

      if (scoreDifference >= 1.5) {
        await this.flagSupplierForReview(
          supplierId,
          evaluation.finalScore,
          `Significant score change: ${previousValues.finalScore} -> ${evaluation.finalScore}`,
        );
      }

      this.logger.debug(`Processed supplier evaluation updated logic for supplier ${supplierId}`);
    } catch (error) {
      this.logger.error(
        `Error processing supplier evaluation updated: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Process supplier-specific logic when evaluation is deleted
   */
  private async processSupplierEvaluationDeleted(
    evaluation: EvaluationDocument,
    supplierId: string,
    reason?: string,
  ): Promise<void> {
    try {
      // Log deletion for compliance purposes
      this.logger.log(
        `Supplier evaluation deleted: supplier=${supplierId}, evaluation=${evaluation._id}, reason=${reason}`,
      );

      // Could trigger additional cleanup or notification logic
      this.logger.debug(`Processed supplier evaluation deleted logic for supplier ${supplierId}`);
    } catch (error) {
      this.logger.error(
        `Error processing supplier evaluation deleted: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Flag supplier for review based on low ratings
   */
  private async flagSupplierForReview(
    supplierId: string,
    score: number,
    reason?: string,
  ): Promise<void> {
    try {
      const flagReason = reason || `Low evaluation score: ${score}/5.0`;

      // This could update a supplier status or create a review request
      await this.supplierModel.findByIdAndUpdate(supplierId, {
        $set: {
          state: 'IN_REVIEW', // Assuming this enum exists
          lastReviewReason: flagReason,
          lastReviewDate: new Date(),
        },
      });

      this.logger.warn(`Supplier ${supplierId} flagged for review: ${flagReason}`);
    } catch (error) {
      this.logger.error(`Error flagging supplier for review: ${error.message}`, error.stack);
    }
  }

  /**
   * Update supplier performance category based on ratings
   */
  private async updateSupplierPerformanceCategory(
    supplierId: string,
    score: number,
  ): Promise<void> {
    try {
      let performanceCategory: string;

      if (score >= 4.5) {
        performanceCategory = 'EXCELLENT';
      } else if (score >= 3.5) {
        performanceCategory = 'GOOD';
      } else if (score >= 2.5) {
        performanceCategory = 'AVERAGE';
      } else if (score >= 1.5) {
        performanceCategory = 'POOR';
      } else {
        performanceCategory = 'VERY_POOR';
      }

      // Update supplier with performance category
      await this.supplierModel.findByIdAndUpdate(supplierId, {
        $set: {
          performanceCategory,
          lastPerformanceUpdate: new Date(),
        },
      });

      this.logger.debug(
        `Updated supplier ${supplierId} performance category to ${performanceCategory}`,
      );
    } catch (error) {
      this.logger.error(
        `Error updating supplier performance category: ${error.message}`,
        error.stack,
      );
    }
  }
}
