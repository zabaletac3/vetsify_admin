import { BadRequestException, Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { BankAccount } from '@shared/enum/supplier.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';

import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { GenerateBankPaymentFileDto } from '../dto/handler-payment.dto';
import { PaymentMethodType } from '../enums/payment.enum';

import { BbvaPaymentFileGeneratorService } from './file-generators/bbva-payment-file-generator.service';

@Injectable()
export class GenerateBankPaymentFileService {
  constructor(
    private readonly bbvaPaymentFileGeneratorService: BbvaPaymentFileGeneratorService,
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<CompanyDocument>,
  ) {}

  async execute(
    userId: string,
    generateBankPaymentFileDto: GenerateBankPaymentFileDto,
  ): Promise<{ url: string; fileName: string }> {
    try {
      const { bank, companyId, payments } = generateBankPaymentFileDto;

      const paymentsFound = await this.validateCompanyAndPayments(companyId, payments, bank);

      switch (bank) {
        case BankAccount.BANCO_BBVA:
          return await this.bbvaPaymentFileGeneratorService.execute(
            companyId,
            paymentsFound,
            userId,
          );
        default:
          throw new BadRequestException('BANK_NOT_SUPPORTED');
      }
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  private async validateCompanyAndPayments(
    companyId: string,
    payments: string[],
    bank: BankAccount,
  ): Promise<PaymentDocument[]> {
    const company = await this.companyModel.findById(companyId, { _id: 1 });

    if (!company) {
      throw new BadRequestException('COMPANY_NOT_FOUND');
    }
    const paymentsFound = await this.paymentModel.find(
      {
        _id: { $in: payments },
      },
      {
        _id: 1,
        companyId: 1,
        paymentMethod: 1,
        approvedAmount: 1,
        beneficiary: 1,
        origin: 1,
      },
    );

    for (const payment of payments) {
      const paymentFound = paymentsFound.find(
        (foundPayment) => foundPayment._id.toString() === payment.toString(),
      );

      if (!paymentFound) {
        throw new BadRequestException('PAYMENT_NOT_FOUND');
      }
      if (paymentFound.companyId.toString() !== company._id.toString()) {
        throw new BadRequestException('PAYMENT_NOT_BELONG_TO_COMPANY');
      }
      if (!this.validatePaymentMethod(paymentFound, bank)) {
        throw new BadRequestException('PAYMENT_METHOD_NOT_SUPPORTED');
      }
      if (paymentFound.approvedAmount <= 0) {
        throw new BadRequestException('PAYMENT_APPROVED_AMOUNT_ZERO_OR_NEGATIVE');
      }

      return paymentsFound;
    }
  }

  private async validatePaymentMethod(
    payment: PaymentDocument,
    bank: BankAccount,
  ): Promise<boolean> {
    switch (bank) {
      case BankAccount.BANCO_BBVA:
        return payment.paymentMethod === PaymentMethodType.TRANSFER;
      default:
        return false;
    }
  }
}
