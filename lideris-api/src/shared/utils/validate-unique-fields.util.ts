import { HttpException, HttpStatus } from '@nestjs/common';
import { Model } from 'mongoose';

export class ValidateUniqueFields {
  public static async validateUniqueFields<T>(model: Model<any>, createOrUpdateDto: T) {
    const uniqueFields = model.schema
      .indexes()
      .filter(([_, options]) => options.unique)
      .map(([fields]) => Object.keys(fields))
      .flat();

    const orConditions = uniqueFields
      .filter((field) => createOrUpdateDto[field] !== undefined)
      .map((field) => ({ [field]: createOrUpdateDto[field] }));

    console.log('orConditions', orConditions);

    if (orConditions.length > 0) {
      const existing = await model.findOne({ $or: orConditions });

      console.log('existing', existing);

      if (existing) {
        const duplicatedField = uniqueFields.find(
          (field) =>
            createOrUpdateDto[field] !== undefined && existing[field] === createOrUpdateDto[field],
        );

        throw new HttpException(`${duplicatedField} already exists`, HttpStatus.BAD_REQUEST);
      }
    }
  }

  public static async validateUniqueFieldsCombinations<T>(
    model: Model<any>,
    dto: T,
    customErrorMessage?: string,
  ) {
    const uniqueIndexes = model.schema.indexes().filter(([_, options]) => options.unique);

    for (const [fields, _] of uniqueIndexes) {
      const fieldNames = Object.keys(fields);
      const allFieldsPresent = fieldNames.every(
        (field) => dto[field] !== undefined && dto[field] !== null,
      );

      if (allFieldsPresent) {
        const query = fieldNames.reduce((acc, field) => {
          acc[field] = dto[field];

          return acc;
        }, {});

        const existing = await model.findOne(query).select(fieldNames.join(' ')).lean();

        if (existing) {
          throw new HttpException(
            customErrorMessage || `The combination of ${fieldNames.join(' + ')} already exists`,
            HttpStatus.BAD_REQUEST,
          );
        }
      }
    }
  }
}
