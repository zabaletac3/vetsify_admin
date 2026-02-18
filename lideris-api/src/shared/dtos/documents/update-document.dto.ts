import { ApiProperty, PartialType } from '@nestjs/swagger';

import { CreateDocumentDto } from './create-document.dto';

export class UpdateDocumentDto extends PartialType(CreateDocumentDto) {
  @ApiProperty({ type: String, required: false, example: 'Justificación del documento' })
  justification?: string;

  @ApiProperty({ type: [String], required: false, example: ['682b76e69a961be3f38ab49d'] })
  documentIds?: string[];
}
