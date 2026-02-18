import { ApiProperty } from '@nestjs/swagger';

export class PurchaseRequestDashboardCardsDto {
  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total purchase requests' })
  totalPurchaseRequests: number;

  @ApiProperty({
    type: Number,
    example: 0,
    default: 0,
    description: 'Total purchase requests pending',
  })
  totalPurchaseRequestsPending: number;

  @ApiProperty({
    type: Number,
    example: 0,
    default: 0,
    description: 'Total purchase requests in review',
  })
  totalPurchaseRequestInReview: number;

  @ApiProperty({
    type: Number,
    example: 0,
    default: 0,
    description: 'Total purchase requests approved',
  })
  totalPurchaseRequestApproved: number;

  @ApiProperty({
    type: Number,
    example: 0,
    default: 0,
    description: 'Total purchase requests rejected',
  })
  totalPurchaseRequestRejected: number;
}

export class PurchaseRequestDashboardHistoryDto {
  @ApiProperty({ type: Date, example: new Date(), description: 'Date' })
  date: Date;

  @ApiProperty({ type: String, example: 'Monday', description: 'Day of the week' })
  dayOfWeek: string;

  @ApiProperty({ type: Number, example: 0, default: 0, description: 'Total purchase requests' })
  totalPurchaseRequests: number;
}

export class PurchaseRequestDashboardDto {
  @ApiProperty({ type: PurchaseRequestDashboardCardsDto, description: 'Cards' })
  cards: PurchaseRequestDashboardCardsDto;

  @ApiProperty({
    type: [PurchaseRequestDashboardHistoryDto],
    description: 'History of purchase requests created by day',
  })
  purchaseRequestHistory: PurchaseRequestDashboardHistoryDto[];

  @ApiProperty({
    type: [PurchaseRequestDashboardHistoryDto],
    description: 'History of purchase requests approved by day(order created)',
  })
  purchaseRequestApprovedHistory: PurchaseRequestDashboardHistoryDto[];
}
