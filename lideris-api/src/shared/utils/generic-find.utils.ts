import { Types, Model } from 'mongoose';
import { HttpException, HttpStatus, Logger } from '@nestjs/common';

/**
 * Generic function to search for a document in any Mongoose model.
 * @param model - Mongoose model where the search will be performed.
 * @param field - Field by which to filter.
 * @param value - Value to search for.
 * @returns Document found or `null`.
 */
export async function genericFind<T>(
  model: Model<T>,
  field: string,
  value: string,
): Promise<T | null> {
  const logger = new Logger('genericFind');

  try {
    let query: Record<string, any>;

    if (field === '_id' && Types.ObjectId.isValid(value)) {
      query = { [field]: new Types.ObjectId(value) };
    } else if (typeof value === 'string') {
      query = { [field]: new RegExp(value, 'i') };
    } else {
      query = { [field]: value };
    }

    const result = await model.findOne(query).lean().exec();

    return result as T | null;
  } catch (error) {
    logger.error(`Error in genericFind: ${error.message}`);
    throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
  }
}
