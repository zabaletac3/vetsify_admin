import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { FormattedHistoryUserLogAudit } from '@shared/interfaces/history-user-log.interface';
import {
  HistoryUserLogAudit,
  HistoryUserLogAuditDocument,
} from '@shared/schemas/history-user-log-audit.schema';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { Model, Types } from 'mongoose';

@Injectable()
export class HistoryUserLogsService {
  constructor(
    @InjectModel(HistoryUserLogAudit.name)
    private readonly historyUserLogAuditModel: Model<HistoryUserLogAuditDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  /**
   * Find all history user log audits
   * @returns Formatted history user log audits
   */
  async findAll(
    pagination: PaginationDto,
  ): Promise<PaginationResponseDto<FormattedHistoryUserLogAudit>> {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [audits, total] = await Promise.all([
        this.historyUserLogAuditModel.find().skip(skip).limit(limit).exec(),
        this.historyUserLogAuditModel.countDocuments(),
      ]);

      const organizedAudits = await this.formattedData(audits);

      return paginateDataUtil([organizedAudits], total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Find history user log audit by id
   * @param id - History user log audit id
   * @returns History user log audit
   */
  async findById(id: string) {
    try {
      return await this.historyUserLogAuditModel.findById(new Types.ObjectId(id)).exec();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Format history user log audits
   * @param data - History user log audits
   * @returns Formatted history user log audits
   */
  private async formattedData(data: HistoryUserLogAudit[]) {
    const auditsByCollection: FormattedHistoryUserLogAudit = {};

    const userIds = data.map((audit) => audit.changeBy.userId);
    const users = await this.userModel.find({ _id: { $in: userIds } }).exec();
    const userMap = new Map(users.map((user) => [user._id.toString(), user.fullName]));

    for (const audit of data) {
      const collection = audit.documentAffected?.collectionName ?? 'unknown';

      if (!auditsByCollection[collection]) {
        auditsByCollection[collection] = { changes: [] };
      }

      auditsByCollection[collection].changes.push({
        operationType: audit.operationType,
        changeBy: {
          userId: audit.changeBy.userId.toString(),
          userRole: audit.changeBy.userRole,
          userName: userMap.get(audit.changeBy.userId.toString()) || 'Unknown User',
        },
        affectedTime: audit.affectedTime.toISOString(),
        documentKey: audit.documentAffected?.collectionKey,
        oldData: audit.documentAffected?.oldData,
        newData: audit.documentAffected?.newData,
        removeData: audit.documentAffected?.removeData,
        truncateData: audit.documentAffected?.truncateData,
      });
    }

    return auditsByCollection;
  }
}
