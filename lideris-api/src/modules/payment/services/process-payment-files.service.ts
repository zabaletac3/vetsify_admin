import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { DocumentStatus } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';
import { GeneratePaymentFilesDto } from '../dto/payments.dto';
import { GeneratePaymentFiles } from '../schemas/generate-payment-files.schema';

@Injectable()
export class ProcessPaymentFilesService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(payload: GeneratePaymentFilesDto, userId: string): Promise<string> {
    const paymentFile: GeneratePaymentFiles = {
      documentUrl: payload.documentUrl,
      documentName: payload.documentName,
      paidValue: 0,
      documentStatus: DocumentStatus.GENERATED,
      generatedBy: new Types.ObjectId(userId),
      paymentsIncluded: payload.payments.map(
        (payment: PaymentDocument) => new Types.ObjectId(payment._id),
      ),
      dateAt: payload.dateAt,
    };
    // Bull operations: update payments - add generated payment files
    const paymentBulkOperations = payload.payments.map((payment: PaymentDocument) => {
      paymentFile.paidValue = payment.approvedAmount;

      return {
        updateOne: {
          filter: { _id: payment._id },
          update: {
            $push: {
              generatedPaymentFiles: paymentFile,
            },
          },
        },
      };
    });

    const result = await this.paymentModel.bulkWrite(paymentBulkOperations);

    return `PAYMENT_FILES_GENERATED: ${result.modifiedCount}`;
  }
}
