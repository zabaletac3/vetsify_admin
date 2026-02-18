import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { AbacFilter } from '@shared/interfaces/abac-filter.interface';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
import { ParentScope } from '@shared/enum/position.enum';

import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { PaymentsFilterDto } from '../dto/payments-filter.dto';
import { PaymentStatus } from '../enums/payment.enum';

@Injectable()
export class FindAndFilterPaymentsService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  async execute(
    companyId: string,
    abacFilterData: { filter: AbacFilter; scope: ParentScope | 'company' },
    filterDto: PaymentsFilterDto,
  ): Promise<PaginationResponseDto<PaymentDocument> & { metrics: Record<string, number> }> {
    const companyExists = await this.companyModel.exists({ _id: new Types.ObjectId(companyId) });

    if (!companyExists) {
      throw new NotFoundException('COMPANY_NOT_FOUND');
    }

    console.log({
      abacFilterData,
      filterDto,
    });

    const { filter: abacFilter, scope } = abacFilterData;
    const filter = this.buildFilter(abacFilter, filterDto);

    console.log({
      abacFilter,
      filter,
    });

    const [payments, total] = await Promise.all([
      this.paymentModel
        .find(filter, {
          _id: 1,
          serial: 1,
          'beneficiary.name': 1,
          'beneficiary.type': 1,
          'beneficiary.identificationType': 1,
          'beneficiary.identificationNumber': 1,
          'beneficiary.bankingInfo': 1,
          paymentType: 1,
          totalInvoiceAmount: 1,
          pendingApprovalBalance: 1,
          scheduledPaymentDate: 1,
          status: 1,
          dueDate: 1,
        })
        .skip(filterDto.skip)
        .limit(filterDto.limit)
        .sort({ createdAt: -1 })
        .lean(),

      this.paymentModel.countDocuments(filter),
    ]);

    const paginatedPayments = paginateDataUtil(payments, total, filterDto);

    // Calcular métricas según el scope
    const metrics = await this.calculateMetrics(abacFilter, scope);

    return { ...paginatedPayments, metrics };
  }

  private buildFilter(
    abacFilter: AbacFilter,
    filterDto: PaymentsFilterDto,
  ): FilterQuery<PaymentDocument> {
    const filter: FilterQuery<PaymentDocument> = {
      ...abacFilter,
    };

    const {
      search,
      paymentType,
      totalValueInitial,
      totalValueFinal,
      pendingBalanceInitial,
      pendingBalanceFinal,
      programedInitialDate,
      programedEndDate,
      isProgramed,
      limitInitialDate,
      limitEndDate,
      status,
    } = filterDto;

    if (search) {
      filter.$or = [
        { 'beneficiary.name': { $regex: search, $options: 'i' } },
        { 'beneficiary.identificationNumber': { $regex: search, $options: 'i' } },
        { 'beneficiary.identificationType': { $regex: search, $options: 'i' } },
        { 'beneficiary.bankingInfo.bankName': { $regex: search, $options: 'i' } },
        { 'beneficiary.bankingInfo.accountNumber': { $regex: search, $options: 'i' } },
        { 'beneficiary.bankingInfo.accountType': { $regex: search, $options: 'i' } },
        { 'beneficiary.bankingInfo.accountHolder': { $regex: search, $options: 'i' } },
        { serial: { $regex: search, $options: 'i' } },
      ];
    }

    if (paymentType) {
      filter.paymentType = paymentType;
    }

    if (totalValueInitial && totalValueFinal) {
      filter.totalInvoiceAmount = { $gte: totalValueInitial, $lte: totalValueFinal };
    } else if (totalValueInitial) {
      filter.totalInvoiceAmount = { $gte: totalValueInitial };
    } else if (totalValueFinal) {
      filter.totalInvoiceAmount = { $lte: totalValueFinal };
    }

    if (pendingBalanceInitial && pendingBalanceFinal) {
      filter.pendingApprovalBalance = { $gte: pendingBalanceInitial, $lte: pendingBalanceFinal };
    } else if (pendingBalanceInitial) {
      filter.pendingApprovalBalance = { $gte: pendingBalanceInitial };
    } else if (pendingBalanceFinal) {
      filter.pendingApprovalBalance = { $lte: pendingBalanceFinal };
    }

    if (programedInitialDate && programedEndDate) {
      filter.scheduledPaymentDate = { $gte: programedInitialDate, $lte: programedEndDate };
    } else if (programedInitialDate) {
      filter.scheduledPaymentDate = { $gte: programedInitialDate };
    } else if (programedEndDate) {
      filter.scheduledPaymentDate = { $lte: programedEndDate };
    }

    if (isProgramed === true) {
      filter.scheduledPaymentDate = { $ne: null };
    } else if (isProgramed === false) {
      filter.$or = [{ scheduledPaymentDate: null }, { scheduledPaymentDate: { $exists: false } }];
    }

    if (limitInitialDate && limitEndDate) {
      filter.dueDate = { $gte: limitInitialDate, $lte: limitEndDate };
    } else if (limitInitialDate) {
      filter.dueDate = { $gte: limitInitialDate };
    } else if (limitEndDate) {
      filter.dueDate = { $lte: limitEndDate };
    }

    if (status) {
      const statuses = status
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      filter.status = { $in: statuses };
    }

    return filter;
  }

  /**
   * Calcula las métricas de pagos según el scope del usuario
   * Las métricas son mutuamente excluyentes con la siguiente prioridad:
   * 1. Con retraso (overdue) - mayor prioridad
   * 2. Por programar/aprobar/gestionar - según scope
   * 3. En gestión
   * 4. Gestionadas - menor prioridad
   * @param abacFilter - Filtro ABAC base
   * @param scope - Scope del usuario
   * @returns Objeto con las métricas calculadas
   */
  private async calculateMetrics(
    abacFilter: AbacFilter,
    scope: ParentScope | 'company',
  ): Promise<Record<string, number>> {
    const now = new Date();

    if (scope === ParentScope.ALL) {
      // Métricas para scope ALL: por programar, por aprobar, en gestión, con retraso
      const [toSchedule, toApprove, inManagement, overdue] = await Promise.all([
        // Por programar: aprobados pero no programados Y NO vencidos
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: { $in: [PaymentStatus.APPROVED_TOTAL, PaymentStatus.APPROVED_PARTIAL] },
          $or: [{ scheduledPaymentDate: null }, { scheduledPaymentDate: { $exists: false } }],
          $and: [
            {
              $or: [{ dueDate: { $gte: now } }, { dueDate: null }, { dueDate: { $exists: false } }],
            },
          ],
        }),
        // Por aprobar: pendientes de aprobación Y NO vencidos
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: PaymentStatus.PENDING,
          $or: [{ dueDate: { $gte: now } }, { dueDate: null }, { dueDate: { $exists: false } }],
        }),
        // En gestión: en proceso de revisión/ejecución Y NO vencidos
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: {
            $in: [
              PaymentStatus.IN_ACCOUNTING_REVIEW,
              PaymentStatus.IN_AUDIT,
              PaymentStatus.IN_BANK_VERIFICATION,
              PaymentStatus.PAYMENT_EXECUTED,
              PaymentStatus.RETENTION_APPLIED,
              PaymentStatus.SCHEDULED,
            ],
          },
          $or: [{ dueDate: { $gte: now } }, { dueDate: null }, { dueDate: { $exists: false } }],
        }),
        // Con retraso: validado por fecha, no por estado (MAYOR PRIORIDAD)
        this.paymentModel.countDocuments({
          ...abacFilter,
          dueDate: { $lt: now },
          status: {
            $nin: [
              PaymentStatus.COMPLETED,
              PaymentStatus.PAID,
              PaymentStatus.CANCELLED,
              PaymentStatus.REJECTED,
            ],
          },
        }),
      ]);

      return {
        toSchedule,
        toApprove,
        inManagement,
        overdue,
      };
    } else {
      // Métricas para otros scopes: por gestionar, en gestión, con retraso, gestionadas
      const [toManage, inManagement, overdue, managed] = await Promise.all([
        // Por gestionar: pendientes de aprobación Y NO vencidos
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: PaymentStatus.PENDING,
          $or: [{ dueDate: { $gte: now } }, { dueDate: null }, { dueDate: { $exists: false } }],
        }),
        // En gestión: en proceso de revisión/ejecución Y NO vencidos
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: {
            $in: [
              PaymentStatus.IN_ACCOUNTING_REVIEW,
              PaymentStatus.IN_AUDIT,
              PaymentStatus.IN_BANK_VERIFICATION,
              PaymentStatus.PAYMENT_EXECUTED,
              PaymentStatus.RETENTION_APPLIED,
              PaymentStatus.SCHEDULED,
            ],
          },
          $or: [{ dueDate: { $gte: now } }, { dueDate: null }, { dueDate: { $exists: false } }],
        }),
        // Con retraso: validado por fecha, no por estado (MAYOR PRIORIDAD)
        this.paymentModel.countDocuments({
          ...abacFilter,
          dueDate: { $lt: now },
          status: {
            $nin: [
              PaymentStatus.COMPLETED,
              PaymentStatus.PAID,
              PaymentStatus.CANCELLED,
              PaymentStatus.REJECTED,
            ],
          },
        }),
        // Gestionadas: completadas, ejecutadas o pagadas
        this.paymentModel.countDocuments({
          ...abacFilter,
          status: {
            $in: [PaymentStatus.COMPLETED, PaymentStatus.PAYMENT_EXECUTED, PaymentStatus.PAID],
          },
        }),
      ]);

      return {
        toManage,
        inManagement,
        overdue,
        managed,
      };
    }
  }
}
