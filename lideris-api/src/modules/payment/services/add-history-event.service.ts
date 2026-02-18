import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

import { PaymentEventType } from '../enums/payment.enum';
import { PaymentDocument, PaymentRecords } from '../schemas/payment.schema';

@Injectable()
export class AddHistoryEventService {
  constructor(
    @InjectModel(PaymentRecords.name)
    private readonly paymentModel: Model<PaymentDocument>,
  ) {}

  async execute(
    payment: PaymentDocument,
    eventType: PaymentEventType,
    userId: Types.ObjectId,
    description?: string,
  ) {
    try {
      // Serial History
      const suffix = payment._id.toString().slice(-4).toUpperCase();
      const random = Math.random().toString(36).substring(2, 5).toUpperCase();
      const serial = `EVT-${suffix}${random}`;

      payment.history = payment.history || [];
      payment.history.push({
        _id: new Types.ObjectId(),
        eventType,
        timestamp: new Date(),
        performedBy: userId,
        description: description || '',
        serial: serial,
      });
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}
