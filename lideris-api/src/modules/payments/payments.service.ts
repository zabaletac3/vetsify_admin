import { HttpException, HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Payment } from '@shared/schemas/payment.schema';
import { CreatePaymentDto } from '@shared/dtos/payments/create-payment.dto';
import { DateTime } from 'luxon';
import PaginationPaymentDto from '@shared/dtos/payments/pagination-payment.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectModel(Payment.name)
    private paymentModel: Model<Payment>,
  ) {}

  /**
   * Creates a new payment record
   * @param createPaymentDto - The payment data to create
   * @returns Promise containing the created payment
   * @throws HttpException if creation fails
   */
  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    try {
      const createdPayment = new this.paymentModel(createPaymentDto);

      return createdPayment.save();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a paginated list of payments with optional filters
   * @param paginationDto - Contains pagination parameters and filters
   * @param paginationDto.skip - Number of records to skip
   * @param paginationDto.limit - Maximum number of records to return
   * @param paginationDto.status - Optional payment status filter
   * @param paginationDto.date - Optional date filter (ISO string)
   * @returns Promise containing an array of payments
   * @throws NotFoundException if no payments are found
   * @throws HttpException for other errors
   */
  async findAll(paginationDto: PaginationPaymentDto): Promise<PaginationResponseDto<Payment>> {
    try {
      if (!paginationDto.companyId) {
        throw new HttpException('Company id is required', HttpStatus.BAD_REQUEST);
      }
      const { skip = 0, limit = 10, status, date } = paginationDto;
      const filter: Record<string, any> = {
        deletedAt: null,
        companyId: new Types.ObjectId(paginationDto.companyId),
        ...(status && { status }),
        ...(date && {
          createdAt: {
            $gte: DateTime.fromISO(date).startOf('day').toJSDate(),
            $lte: DateTime.fromISO(date).endOf('day').toJSDate(),
          },
        }),
      };

      const [payments, total] = await Promise.all([
        this.paymentModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        this.paymentModel.countDocuments(filter),
      ]);

      return paginateDataUtil(payments, total, paginationDto);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Retrieves a single payment by ID
   * @param id - The payment ID to find
   * @returns Promise containing the found payment
   * @throws NotFoundException if payment is not found
   * @throws HttpException for other errors
   */
  async findOne(id: string): Promise<Payment> {
    try {
      const payment = await this.paymentModel.findById(id).lean();

      if (!payment) {
        throw new NotFoundException(`Payment with ID ${id} not found`);
      }

      return payment;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates an existing payment
   * @param id - The payment ID to update
   * @param updatePaymentDto - The new payment data
   * @returns Promise containing the updated payment
   * @throws NotFoundException if payment is not found
   * @throws HttpException for other errors
   */
  async update(id: string, updatePaymentDto: CreatePaymentDto): Promise<Payment> {
    try {
      const updatedPayment = await this.paymentModel
        .findByIdAndUpdate(id, updatePaymentDto, { new: true })
        .exec();

      if (!updatedPayment) {
        throw new NotFoundException(`Payment with ID ${id} not found`);
      }

      return updatedPayment;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Soft deletes a payment by setting its deletedAt field
   * @param id - The payment ID to delete
   * @returns Promise containing the deleted payment
   * @throws NotFoundException if payment is not found
   * @throws HttpException for other errors
   */
  async remove(id: string): Promise<Payment> {
    try {
      const deletedPayment = await this.paymentModel
        .findByIdAndUpdate(id, { deletedAt: new Date().toISOString() })
        .lean();

      if (!deletedPayment) {
        throw new NotFoundException(`Payment with ID ${id} not found`);
      }

      return deletedPayment;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
