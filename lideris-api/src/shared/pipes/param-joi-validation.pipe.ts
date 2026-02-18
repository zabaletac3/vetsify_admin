import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ObjectSchema } from 'joi';

@Injectable()
export class ParamJoiValidationPipe implements PipeTransform {
  constructor(private schema: ObjectSchema) {}

  transform(value: any, metadata: ArgumentMetadata) {
    if (metadata.type !== 'param') return value;

    const { error, value: validatedValue } = this.schema.validate(value, {
      abortEarly: false,
    });

    if (error) {
      throw new BadRequestException(error);
    }

    return validatedValue;
  }
}
