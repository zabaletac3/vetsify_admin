import { ApiProperty } from '@nestjs/swagger';

export class ResponseHistoryUserLogAudit {
  @ApiProperty({ example: 'update' })
  operationType: string;

  @ApiProperty({
    example: { userId: '123', userRole: 'admin' },
  })
  changeBy: { userId: string; userRole: string };

  @ApiProperty({ example: '2024-03-27T12:00:00Z' })
  affectedTime: string;

  @ApiProperty({ example: { _id: 'abc123' } })
  documentKey: { _id: string };

  @ApiProperty({ example: { field1: 'oldValue' } })
  oldData: string | Record<string, any>;

  @ApiProperty({ example: { field1: 'newValue' }, nullable: true })
  newData: Record<string, any> | null;

  @ApiProperty({ type: [Object], example: [] })
  removeData: any[];

  @ApiProperty({ type: [Object], example: [] })
  truncateData: any[];
}
