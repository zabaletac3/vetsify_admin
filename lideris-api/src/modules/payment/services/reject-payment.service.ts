import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { PaymentStatus, PaymentEventType } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';

@Injectable()
export class RejectPaymentService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(
    payment: PaymentDocument,
    payload: any,
    userId: Types.ObjectId,
  ): Promise<PaymentDocument> {
    const historyEvent = {
      eventType: PaymentEventType.REJECTED,
      previousStatus: payment.status,
      newStatus: PaymentStatus.REJECTED,
      timestamp: new Date(),
      performedBy: userId,
      comments: payload.reason,
    };

    return this.paymentModel.findByIdAndUpdate(
      payment._id,
      {
        $set: {
          status: PaymentStatus.REJECTED,
          rejectionReason: payload.reason,
          rejectedBy: userId,
          rejectionDate: new Date(),
        },
        $push: { history: historyEvent },
      },
      { new: true },
    );
  }
}
