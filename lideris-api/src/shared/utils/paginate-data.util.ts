import PaginationDto, { PaginationResponseDto } from '@shared/dtos/pagination.dto';

export const paginateDataUtil = <T>(
  data: T[],
  total: number,
  paginationDto: PaginationDto,
  alreadyPaginated = true,
): PaginationResponseDto<T> => {
  const rawLimit = Number(paginationDto?.limit);
  const rawSkip = Number(paginationDto?.skip);

  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 10;
  const skip = Number.isFinite(rawSkip) && rawSkip >= 0 ? Math.floor(rawSkip) : 0;

  const items = alreadyPaginated ? data : data.slice(skip, skip + limit);
  const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

  return {
    items,
    total,
    totalPages,
  };
};
