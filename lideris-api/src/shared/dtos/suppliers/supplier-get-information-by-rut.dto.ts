import { ApiProperty } from '@nestjs/swagger';

export class SupplierGetInformationByRutDto {
  @ApiProperty({
    type: String,
    example:
      'https://lideris.s3.us-east-1.amazonaws.com/users/68080cd43272f8f1e58dee70/documents/1760017876883-quotes11.pdf',
    description: 'URL del RUT del proveedor',
  })
  rutUrl: string;
}
