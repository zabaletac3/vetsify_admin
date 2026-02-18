import { Type, applyDecorators } from '@nestjs/common';
import { ApiResponseOptions, ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';
import { PaginationResponseDto } from '@shared/dtos/pagination.dto';

export function ApiPaginatedResponse<T extends Type<any>>(
  model: T,
  options: Omit<ApiResponseOptions, 'schema'> = {},
) {
  return applyDecorators(
    ApiExtraModels(PaginationResponseDto, model),
    ApiOkResponse({
      ...options,
      description: options.description || `Paginated list of ${model.name}`,
      schema: {
        title: `PaginatedResponseOf${model.name}`,
        allOf: [
          { $ref: getSchemaPath(PaginationResponseDto) },
          {
            properties: {
              items: {
                type: 'array',
                description: `Array of ${model.name} objects`,
                items: { $ref: getSchemaPath(model) },
              },
            },
          },
        ],
      },
    }),
  );
}
