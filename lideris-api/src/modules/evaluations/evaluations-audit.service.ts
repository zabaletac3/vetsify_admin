import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EvaluationAudit, EvaluationAuditDocument } from '@shared/schemas/evaluation-audit.schema';
import { AuditAction } from '@shared/enum/evaluation.enum';

@Injectable()
export class EvaluationsAuditService {
  private readonly logger = new Logger(EvaluationsAuditService.name);

  constructor(
    @InjectModel(EvaluationAudit.name)
    private readonly evaluationAuditModel: Model<EvaluationAuditDocument>,
  ) {}

  /**
   * Log a change to an evaluation
   */
  async logChange(
    evaluationId: string,
    action: AuditAction,
    userId: string,
    previousValues: Record<string, any> | null,
    newValues: Record<string, any> | null,
    reason?: string,
    metadata?: {
      ipAddress?: string;
      userAgent?: string;
      [key: string]: any;
    },
  ): Promise<EvaluationAudit> {
    try {
      const auditLog = new this.evaluationAuditModel({
        evaluationId: new Types.ObjectId(evaluationId),
        action,
        performedBy: new Types.ObjectId(userId),
        previousValues,
        newValues,
        reason,
        timestamp: new Date(),
        ...metadata,
      });

      const savedAudit = await auditLog.save();

      this.logger.debug(
        `Audit log created for evaluation ${evaluationId}: ${action} by user ${userId}`,
      );

      return savedAudit;
    } catch (error) {
      this.logger.error(
        `Error creating audit log for evaluation ${evaluationId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get complete audit history for an evaluation
   */
  async getEvaluationHistory(
    evaluationId: string,
    options?: {
      limit?: number;
      offset?: number;
      actions?: AuditAction[];
    },
  ): Promise<{ audits: EvaluationAudit[]; total: number }> {
    try {
      const query: any = {
        evaluationId: new Types.ObjectId(evaluationId),
      };

      if (options?.actions && options.actions.length > 0) {
        query.action = { $in: options.actions };
      }

      const total = await this.evaluationAuditModel.countDocuments(query);

      const audits = await this.evaluationAuditModel
        .find(query)
        .sort({ timestamp: -1 })
        .skip(options?.offset || 0)
        .limit(options?.limit || 50)
        .populate([
          { path: 'performedBy', select: 'name email' },
          { path: 'evaluationId', select: 'entityType entityId finalScore weightedAverage' },
        ])
        .exec();

      return { audits, total };
    } catch (error) {
      this.logger.error(
        `Error getting audit history for evaluation ${evaluationId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Restore an evaluation to a previous version
   */
  async restoreEvaluationVersion(
    evaluationId: string,
    auditId: string,
    userId: string,
    reason?: string,
  ): Promise<any> {
    try {
      // Get the audit record to restore
      const auditRecord = await this.evaluationAuditModel.findOne({
        _id: auditId,
        evaluationId: new Types.ObjectId(evaluationId),
      });

      if (!auditRecord) {
        throw new Error(`Audit record ${auditId} not found for evaluation ${evaluationId}`);
      }

      if (!auditRecord.previousValues) {
        throw new Error(`Audit record ${auditId} has no previous values to restore`);
      }

      // Get current evaluation for comparison
      const { Evaluation } = await import('@shared/schemas/evaluation.schema');
      const EvaluationModel = this.evaluationAuditModel.db.model(Evaluation.name);

      const currentEvaluation = await EvaluationModel.findById(evaluationId);

      if (!currentEvaluation) {
        throw new Error(`Evaluation ${evaluationId} not found`);
      }

      // Restore the evaluation to previous values
      const restoredEvaluation = await EvaluationModel.findByIdAndUpdate(
        evaluationId,
        {
          ...auditRecord.previousValues,
          $set: {
            updatedAt: new Date(),
          },
        },
        { new: true },
      );

      // Log the restore action
      await this.logChange(
        evaluationId,
        AuditAction.RESTORED,
        userId,
        currentEvaluation.toObject(),
        auditRecord.previousValues,
        reason || `Restored to version from ${auditRecord.timestamp}`,
        {
          restoredFromAuditId: auditId,
          restoredFromTimestamp: auditRecord.timestamp,
        },
      );

      this.logger.log(`Evaluation ${evaluationId} restored to version from audit ${auditId}`);

      return restoredEvaluation;
    } catch (error) {
      this.logger.error(
        `Error restoring evaluation ${evaluationId} to audit ${auditId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get user's evaluation activity
   */
  async getUserEvaluationActivity(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
      actions?: AuditAction[];
    },
  ): Promise<{ audits: EvaluationAudit[]; total: number }> {
    try {
      const query: any = {
        performedBy: new Types.ObjectId(userId),
      };

      if (options?.startDate || options?.endDate) {
        query.timestamp = {};
        if (options.startDate) {
          query.timestamp.$gte = options.startDate;
        }
        if (options.endDate) {
          query.timestamp.$lte = options.endDate;
        }
      }

      if (options?.actions && options.actions.length > 0) {
        query.action = { $in: options.actions };
      }

      const total = await this.evaluationAuditModel.countDocuments(query);

      const audits = await this.evaluationAuditModel
        .find(query)
        .sort({ timestamp: -1 })
        .skip(options?.offset || 0)
        .limit(options?.limit || 50)
        .populate([
          { path: 'performedBy', select: 'name email' },
          { path: 'evaluationId', select: 'entityType entityId finalScore weightedAverage' },
        ])
        .exec();

      return { audits, total };
    } catch (error) {
      this.logger.error(
        `Error getting user activity for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Get evaluation statistics for audit purposes
   */
  async getAuditStatistics(filters?: {
    startDate?: Date;
    endDate?: Date;
    entityType?: string;
    companyId?: string;
  }): Promise<{
    totalChanges: number;
    changesByAction: Record<AuditAction, number>;
    changesByUser: Array<{ userId: string; userName: string; count: number }>;
    changesByDate: Array<{ date: string; count: number }>;
    mostActiveUsers: Array<{ userId: string; userName: string; actionCount: number }>;
  }> {
    try {
      const matchStage: any = {};

      if (filters?.startDate || filters?.endDate) {
        matchStage.timestamp = {};
        if (filters.startDate) {
          matchStage.timestamp.$gte = filters.startDate;
        }
        if (filters.endDate) {
          matchStage.timestamp.$lte = filters.endDate;
        }
      }

      // Get total changes
      const totalChanges = await this.evaluationAuditModel.countDocuments(matchStage);

      // Get changes by action type
      const changesByActionPipeline = [
        { $match: matchStage },
        { $group: { _id: '$action', count: { $sum: 1 } } },
      ];
      const actionResults = await this.evaluationAuditModel.aggregate(changesByActionPipeline);

      const changesByAction = {} as Record<AuditAction, number>;

      actionResults.forEach((result) => {
        changesByAction[result._id as AuditAction] = result.count;
      });

      // Get changes by user
      const changesByUserPipeline = [
        { $match: matchStage },
        {
          $group: {
            _id: '$performedBy',
            count: { $sum: 1 },
            lastActivity: { $max: '$timestamp' },
          },
        },
        { $sort: { count: -1 as any } },
        { $limit: 10 },
      ];

      const userResults = await this.evaluationAuditModel.aggregate(changesByUserPipeline);
      const userIds = userResults.map((result) => result._id);

      // Get user details
      const { User } = await import('@shared/schemas/user.schema');
      const UserModel = this.evaluationAuditModel.db.model(User.name);
      const users = await UserModel.find({ _id: { $in: userIds } }).select('name email');

      const changesByUser = userResults.map((result) => {
        const user = users.find((u) => u._id.toString() === result._id.toString());

        return {
          userId: result._id.toString(),
          userName: user?.name || 'Unknown',
          count: result.count,
        };
      });

      // Get changes by date (last 30 days)
      const thirtyDaysAgo = new Date();

      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const changesByDatePipeline = [
        {
          $match: {
            ...matchStage,
            timestamp: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$timestamp',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 as any } },
      ];

      const dateResults = await this.evaluationAuditModel.aggregate(changesByDatePipeline);
      const changesByDate = dateResults.map((result) => ({
        date: result._id,
        count: result.count,
      }));

      // Get most active users
      const mostActiveUsers = changesByUser.slice(0, 5).map((user) => ({
        userId: user.userId,
        userName: user.userName,
        actionCount: user.count,
      }));

      return {
        totalChanges,
        changesByAction,
        changesByUser,
        changesByDate,
        mostActiveUsers,
      };
    } catch (error) {
      this.logger.error(`Error getting audit statistics: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Clean up old audit logs (for maintenance purposes)
   */
  async cleanupOldAuditLogs(olderThanDays: number = 365): Promise<{ deletedCount: number }> {
    try {
      const cutoffDate = new Date();

      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      const result = await this.evaluationAuditModel.deleteMany({
        timestamp: { $lt: cutoffDate },
      });

      this.logger.log(
        `Cleaned up ${result.deletedCount} audit logs older than ${olderThanDays} days`,
      );

      return { deletedCount: result.deletedCount };
    } catch (error) {
      this.logger.error(`Error cleaning up old audit logs: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Export audit logs for compliance purposes
   */
  async exportAuditLogs(
    filters: {
      startDate?: Date;
      endDate?: Date;
      entityType?: string;
      userId?: string;
      action?: AuditAction;
    },
    format: 'json' | 'csv' = 'json',
  ): Promise<any> {
    try {
      const query: any = {};

      if (filters.startDate || filters.endDate) {
        query.timestamp = {};
        if (filters.startDate) {
          query.timestamp.$gte = filters.startDate;
        }
        if (filters.endDate) {
          query.timestamp.$lte = filters.endDate;
        }
      }

      if (filters.userId) {
        query.performedBy = new Types.ObjectId(filters.userId);
      }

      if (filters.action) {
        query.action = filters.action;
      }

      const audits = await this.evaluationAuditModel
        .find(query)
        .sort({ timestamp: -1 })
        .populate([
          { path: 'performedBy', select: 'name email' },
          { path: 'evaluationId', select: 'entityType entityId finalScore' },
        ])
        .exec();

      if (format === 'csv') {
        // Convert to CSV format
        const headers = [
          'timestamp',
          'action',
          'performedBy',
          'performedByEmail',
          'evaluationId',
          'entityType',
          'entityId',
          'reason',
          'ipAddress',
        ];

        const csvRows = audits.map((audit) => [
          audit.timestamp.toISOString(),
          audit.action,
          (audit.performedBy as any)?.name || '',
          (audit.performedBy as any)?.email || '',
          audit.evaluationId?.toString() || '',
          (audit.evaluationId as any)?.entityType || '',
          (audit.evaluationId as any)?.entityId?.toString() || '',
          audit.reason || '',
          audit.ipAddress || '',
        ]);

        return {
          headers,
          rows: csvRows,
          filename: `audit-logs-${new Date().toISOString().split('T')[0]}.csv`,
        };
      }

      return {
        audits,
        filename: `audit-logs-${new Date().toISOString().split('T')[0]}.json`,
      };
    } catch (error) {
      this.logger.error(`Error exporting audit logs: ${error.message}`, error.stack);
      throw error;
    }
  }
}
