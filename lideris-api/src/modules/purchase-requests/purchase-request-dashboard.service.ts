import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PurchaseRequestStatus } from '@shared/enum/purchase-request.enum';
import { PurchaseRequest } from '@shared/schemas/purchase-request.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { PurchaseRequestFilterDto } from '@shared/dtos/purchase-request/purchase-request-filter.dto';
import { DateTime } from 'luxon';
import {
  PurchaseRequestDashboardCardsDto,
  PurchaseRequestDashboardDto,
  PurchaseRequestDashboardHistoryDto,
} from '@shared/dtos/purchase-request/purchase-request-dashboard.dto';
import { IUserDataJWT } from '@shared/interfaces/decodeJWT.interface';
import {
  IPurchaseRequestDashboard,
  IPurchaseRequestDashboardHistory,
} from '@shared/interfaces/dashboard.interface';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';

@Injectable()
export class PurchaseRequestDashboardService {
  private readonly logger = new Logger(PurchaseRequestDashboardService.name);

  constructor(
    @InjectModel(PurchaseRequest.name)
    private purchaseRequestModel: Model<PurchaseRequest>,
  ) {}

  /**
   * Get purchase request metrics
   * @param purchaseRequestFilterDto - Filter options
   * @returns Purchase request metrics
   */
  async getPurchaseRequestMetrics(
    purchaseRequestFilterDto: PurchaseRequestFilterDto,
    abacFilters: AbacFilter,
  ) {
    try {
      // Optimized date handling
      const now = DateTime.now();
      let dateInit = purchaseRequestFilterDto?.startDate
        ? DateTime.fromISO(purchaseRequestFilterDto.startDate.toString())
        : now.startOf('month');

      let dateEnd = purchaseRequestFilterDto?.endDate
        ? DateTime.fromISO(purchaseRequestFilterDto.endDate.toString())
        : now.endOf('month');

      // Validations
      if (!dateInit.isValid || !dateEnd.isValid) {
        throw new HttpException('Invalid date format', HttpStatus.BAD_REQUEST);
      }

      if (dateInit > dateEnd) {
        throw new HttpException('startDate cannot be after endDate', HttpStatus.BAD_REQUEST);
      }

      // Save the original dates
      const originalDateInit = dateInit.startOf('day');
      const originalDateEnd = dateEnd.endOf('day');

      // Check if the dates are the same day
      const isSameDay = dateInit.hasSame(dateEnd, 'day');

      if (isSameDay) {
        dateInit = dateInit.startOf('week');
        dateEnd = dateEnd.endOf('week');
      }

      // Optimized filter construction
      const purchaseRequestFilterHistory: FilterQuery<PurchaseRequest> = {
        companyId: new Types.ObjectId(purchaseRequestFilterDto.companyId),
        createdAt: { $gte: dateInit.toJSDate(), $lte: dateEnd.toJSDate() },
      };
      const purchaseRequestFilterMetrics: FilterQuery<PurchaseRequest> = {
        companyId: new Types.ObjectId(purchaseRequestFilterDto.companyId),
        createdAt: { $gte: originalDateInit.toJSDate(), $lte: originalDateEnd.toJSDate() },
      };

      // if (purchaseRequestFilterDto?.userId) {
      //   purchaseRequestFilterHistory.requestBy = new Types.ObjectId(
      //     purchaseRequestFilterDto.userId,
      //   );
      //   purchaseRequestFilterMetrics.requestBy = new Types.ObjectId(
      //     purchaseRequestFilterDto.userId,
      //   );
      // }

      if (purchaseRequestFilterDto?.status) {
        purchaseRequestFilterHistory.status = purchaseRequestFilterDto.status;
        purchaseRequestFilterMetrics.status = purchaseRequestFilterDto.status;
      }

      const finalFilterHistory = {
        ...purchaseRequestFilterHistory,
        ...abacFilters,
      };
      const finalFilterMetrics = {
        ...purchaseRequestFilterMetrics,
        ...abacFilters,
      };

      console.log('FINAL FILTER HISTORY', finalFilterHistory);
      console.log('FINAL FILTER METRICS', finalFilterMetrics);

      // Database query
      const [purchaseRequestsHistory, purchaseRequestsMetrics] = await Promise.all([
        this.purchaseRequestModel
          .find(finalFilterHistory)
          .select('createdAt status orderCreatedDate orderCreated')
          .lean(),
        this.purchaseRequestModel
          .find(finalFilterMetrics)
          .select('createdAt status orderCreatedDate orderCreated')
          .lean(),
      ]);

      // Optimized metrics calculation
      const statusCounts = this.calculateStatusCounts(purchaseRequestsMetrics);
      const historyData = this.generateHistoryData(purchaseRequestsHistory, dateInit, dateEnd);

      // Response construction
      const purchaseRequestDashboardDto = new PurchaseRequestDashboardDto();

      // The values are added to the dashboard dto
      purchaseRequestDashboardDto.cards = this.buildCardsDto(
        statusCounts,
        purchaseRequestsMetrics.length,
      );
      purchaseRequestDashboardDto.purchaseRequestHistory = historyData.purchaseRequestHistory;
      purchaseRequestDashboardDto.purchaseRequestApprovedHistory =
        historyData.purchaseRequestApprovedHistory;

      return purchaseRequestDashboardDto;
    } catch (e) {
      throw new HttpException(e.message, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Calculates the status counts for the purchase request dashboard
   * @param purchaseRequests - list of purchase requests
   * @returns Map of status counts
   */
  private calculateStatusCounts(purchaseRequests: PurchaseRequest[]): Map<string, number> {
    const statusCounts = new Map<string, number>();

    purchaseRequests.forEach((request) => {
      const count = statusCounts.get(request.status) || 0;

      statusCounts.set(request.status, count + 1);
    });

    return statusCounts;
  }

  /**
   * Builds the cards DTO for the purchase request dashboard
   * @param statusCounts - map of status counts
   * @param total - total purchase requests
   * @returns PurchaseRequestDashboardCardsDto
   */
  private buildCardsDto(
    statusCounts: Map<string, number>,
    total: number,
  ): PurchaseRequestDashboardCardsDto {
    const cards = new PurchaseRequestDashboardCardsDto();

    cards.totalPurchaseRequests = total;
    cards.totalPurchaseRequestsPending = statusCounts.get(PurchaseRequestStatus.new) || 0;
    cards.totalPurchaseRequestInReview = statusCounts.get(PurchaseRequestStatus.onReview) || 0;
    cards.totalPurchaseRequestApproved = statusCounts.get(PurchaseRequestStatus.approved) || 0;
    cards.totalPurchaseRequestRejected = statusCounts.get(PurchaseRequestStatus.rejected) || 0;

    return cards;
  }

  /**
   * Generates the history data for the purchase request dashboard
   * @param purchaseRequests - list of purchase requests
   * @param dateInit - start date
   * @param dateEnd - end date
   * @returns PurchaseRequestDashboardHistoryDto
   */
  private generateHistoryData(
    purchaseRequests: PurchaseRequest[],
    dateInit: DateTime,
    dateEnd: DateTime,
  ): IPurchaseRequestDashboardHistory {
    const historyData: IPurchaseRequestDashboardHistory = {
      purchaseRequestHistory: [],
      purchaseRequestApprovedHistory: [],
    };

    // Requests history and approved history are mapped by date
    const requestsByDate = this.groupRequestsByDate(purchaseRequests);

    let currentDate = dateInit;

    while (currentDate <= dateEnd) {
      const dateKey = currentDate.toISODate();
      const dailyRequests = requestsByDate.get(dateKey) || {
        purchaseRequestHistory: [],
        purchaseRequestApprovedHistory: [],
      };

      const requestHistoryItem = new PurchaseRequestDashboardHistoryDto();
      const approvedHistoryItem = new PurchaseRequestDashboardHistoryDto();

      // The request history data is added
      requestHistoryItem.date = currentDate.toJSDate();
      requestHistoryItem.totalPurchaseRequests = dailyRequests.purchaseRequestHistory.length;
      requestHistoryItem.dayOfWeek = this.getDayOfWeek(currentDate.toJSDate());

      // The approved request history data is added
      approvedHistoryItem.date = currentDate.toJSDate();
      approvedHistoryItem.totalPurchaseRequests =
        dailyRequests.purchaseRequestApprovedHistory.length;
      approvedHistoryItem.dayOfWeek = this.getDayOfWeek(currentDate.toJSDate());

      // The request history data and approved request history data are added
      historyData.purchaseRequestHistory.push(requestHistoryItem);
      historyData.purchaseRequestApprovedHistory.push(approvedHistoryItem);

      currentDate = currentDate.plus({ days: 1 });
    }

    return historyData;
  }

  /**
   * Creation of service for cards and purchase request history from dashboard
   * @param purchaseRequests - list of purchase requests
   * @returns Map of purchase requests by date
   */
  private groupRequestsByDate(
    purchaseRequests: PurchaseRequest[],
  ): Map<string, IPurchaseRequestDashboard> {
    const grouped = new Map<string, IPurchaseRequestDashboard>();

    // Requests are grouped by date
    purchaseRequests.forEach((request) => {
      const requestDate = DateTime.fromJSDate(new Date(request.createdAt));
      const dateCreatedKey = requestDate.toISODate();

      // A new group is created if it does not exist
      if (!grouped.has(dateCreatedKey)) {
        grouped.set(dateCreatedKey, {
          purchaseRequestHistory: [],
          purchaseRequestApprovedHistory: [],
        });
      }

      // The request is added to the purchase request history group
      grouped.get(dateCreatedKey)!.purchaseRequestHistory.push(request);

      // The request is added to the purchase request approved group if there is a purchase order and the request is approved
      if (request.orderCreated && request.status === PurchaseRequestStatus.approved) {
        // The approval date of the request is obtained, if it does not exist the creation date is used
        const dateApprovedKey = request.orderCreatedDate
          ? DateTime.fromJSDate(new Date(request.orderCreatedDate)).toISODate()
          : dateCreatedKey;

        // A new group is created if it does not exist
        if (!grouped.has(dateApprovedKey)) {
          grouped.set(dateApprovedKey, {
            purchaseRequestHistory: [],
            purchaseRequestApprovedHistory: [],
          });
        }

        // The request is added to the purchase request approved group
        grouped.get(dateApprovedKey)!.purchaseRequestApprovedHistory.push(request);
      }
    });

    return grouped;
  }

  /**
   * Get the day of the week
   * @param date - Date
   * @returns Day of the week
   */
  private getDayOfWeek(date: Date): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return days[date.getDay()];
  }
}
