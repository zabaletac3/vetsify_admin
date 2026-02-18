import { ApiProperty } from '@nestjs/swagger';

export class SubPaginationEmployeeDto {
  @ApiProperty({ type: Number, required: false, default: 10 })
  historyLimit: number;
  @ApiProperty({ type: Number, required: false, default: 0 })
  historySkip: number;
  @ApiProperty({ type: Number, required: false, default: 10 })
  documentLimit: number;
  @ApiProperty({ type: Number, required: false, default: 0 })
  documentSkip: number;
  @ApiProperty({ type: Number, required: false, default: 10 })
  statusHistoryLimit: number;
  @ApiProperty({ type: Number, required: false, default: 0 })
  statusHistorySkip: number;
  @ApiProperty({ type: String, required: false, example: 'name' })
  historySearch?: string;
  @ApiProperty({ type: String, required: false, example: 'name' })
  documentSearch?: string;
  @ApiProperty({ type: String, required: false, example: 'name' })
  statusHistorySearch?: string;
}
