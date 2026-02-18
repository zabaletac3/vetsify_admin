import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { ContactInformation } from '@shared/schemas/supplier/supplier-contact-information.schema';
import { BankInformation } from '@shared/schemas/supplier/supplier-bank-information.schema';

import { CreateSupplierDto } from './create-supplier-dto';

export class AddOrRemoveContactInformationDto {
  @ApiProperty({
    type: String,
    required: true,
    enum: AddOrRemoveQuery,
    example: AddOrRemoveQuery.ADD,
  })
  action: AddOrRemoveQuery;

  @ApiProperty({
    type: ContactInformation,
    required: true,
    example: [
      {
        email: 'john.doe@example.com',
        phone: '+57 317 890 1234',
        isPrimary: true,
        extensionNumber: '004',
        area: 'John Doe',
      },
    ],
  })
  contactInformation: ContactInformation[];
}

export class UpdateContactInformationDto {
  @ApiProperty({ type: String, required: false, example: 'old@email.com' })
  oldEmail?: string;

  @ApiProperty({
    type: ContactInformation,
    required: false,
    example: {
      email: 'john.doe@example.com',
      phone: '+57 317 890 1234',
      extensionNumber: '004',
      area: 'John Doe',
      isPrimary: true,
      address: '123 Main St',
      city: 'New York',
    },
  })
  newContactInformation?: ContactInformation;
}

export class AddOrRemoveBankInformationDto {
  @ApiProperty({
    type: String,
    required: true,
    enum: AddOrRemoveQuery,
    example: AddOrRemoveQuery.ADD,
  })
  action: AddOrRemoveQuery;

  @ApiProperty({
    type: [BankInformation],
    required: true,
  })
  bankInformation: BankInformation[];
}

export class UpdateBankInformationDto {
  @ApiProperty({ type: String, required: true, example: '1234567890' })
  oldBankNumber: string;

  @ApiProperty({
    type: BankInformation,
    required: true,
  })
  newBankInformation: BankInformation;
}

export class UpdateSuppliersDto extends PartialType(
  OmitType(CreateSupplierDto, ['auditLogs', 'documents', 'contactInformation', 'bankInformation']),
) {
  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  auditLogsToAdd?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  auditLogsToRemove?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  documentsToAdd?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['677e8561bb14a8a6b3dc2cd1', '677e8561bb14a8a6b3dc2cd1'],
  })
  documentsToRemove?: string[];

  @ApiProperty({
    type: AddOrRemoveContactInformationDto,
    required: false,
    example: {
      action: AddOrRemoveQuery.ADD,
      contactInformation: [
        {
          name: 'John Doe',
          email: 'john.doe@example.com',
          phone: '+57 317 890 1234',
          isPrimary: true,
        },
      ],
    },
  })
  addOrRemoveContactInformation?: AddOrRemoveContactInformationDto;

  @ApiProperty({
    type: UpdateContactInformationDto,
    required: false,
    example: {
      oldEmail: 'old@email.com',
      contactInformation: {
        area: 'John Doe',
        extensionNumber: '004',
        city: 'New York',
        address: '123 Main St',
        email: 'john.doe@example.com',
        phone: '+57 317 890 1234',
        isPrimary: true,
      },
    },
  })
  updateContactInformation?: UpdateContactInformationDto;

  @ApiProperty({
    type: AddOrRemoveBankInformationDto,
    required: false,
  })
  addOrRemoveBankInformation?: AddOrRemoveBankInformationDto;

  @ApiProperty({
    type: UpdateBankInformationDto,
    required: false,
  })
  updateBankInformation?: UpdateBankInformationDto;
}
