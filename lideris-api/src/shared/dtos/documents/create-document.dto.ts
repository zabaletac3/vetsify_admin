import { ApiProperty } from '@nestjs/swagger';

export class CreateDocumentDto {
  @ApiProperty({ type: String, required: true, example: 'documento1.pdf' })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Documento de prueba' })
  description: string;

  @ApiProperty({ type: String, required: true, example: 'https://www.s3.com/documento1.pdf' })
  link: string;

  @ApiProperty({ type: String, required: false, example: '1024' })
  size: string;

  @ApiProperty({ type: [String], required: false, example: ['682b76e69a961be3f38ab49d'] })
  documentIds?: string[];

  @ApiProperty({ type: Boolean, required: false, example: false })
  isPinned?: boolean;
}
