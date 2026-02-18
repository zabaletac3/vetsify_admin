import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { BankAccountInfo } from '@shared/schemas/company.schema';

import CreateCompanyDto from './create-company.dto';

export class UpdateCompanyDto extends PartialType(
  OmitType(CreateCompanyDto, ['apps', 'parents', 'bankAccounts']),
) {
  @ApiProperty({ type: [String], required: false, example: ['682f4444ad54b5eadecb91d2'] })
  addApps?: string[];

  @ApiProperty({ type: [String], required: false, example: ['682f4444ad54b5eadecb91d2'] })
  removeApps?: string[];

  @ApiProperty({ type: [String], required: false, example: ['682f4444ad54b5eadecb91d2'] })
  addParents?: string[];

  @ApiProperty({ type: [String], required: false, example: ['682f4444ad54b5eadecb91d2'] })
  removeParents?: string[];

  @ApiProperty({ type: BankAccountInfo, required: false })
  addBankAccount?: BankAccountInfo;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Number of the bank account to remove',
    example: '1234567890',
  })
  removeBankAccount?: string;
}
