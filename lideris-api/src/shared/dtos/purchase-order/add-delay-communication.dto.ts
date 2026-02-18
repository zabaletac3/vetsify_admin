import { ApiProperty } from '@nestjs/swagger';
import { CommunicationMedium } from '@shared/enum/communication-medium.enum';

export class AddDelayCommunicationDto {
  @ApiProperty({
    type: String,
    required: true,
    example: 'Juan Pérez',
    description: 'Contact person name',
  })
  contactName: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'Gerente de Ventas',
    description: 'Contact person position/role',
  })
  contactPosition: string;

  @ApiProperty({
    type: String,
    required: true,
    example: '+57 300 123 4567',
    description: 'Contact person phone number',
  })
  contactPhone: string;

  @ApiProperty({
    type: String,
    required: true,
    example: 'juan.perez@proveedor.com',
    description: 'Contact person email',
  })
  contactEmail: string;

  @ApiProperty({
    type: Date,
    required: true,
    example: '2024-01-15T10:30:00Z',
    description: 'Date of communication',
  })
  communicationDate: Date;

  @ApiProperty({
    type: String,
    enum: CommunicationMedium,
    required: true,
    example: CommunicationMedium.EMAIL,
    description: 'Communication medium used',
  })
  communicationMedium: CommunicationMedium;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Se discutió el retraso en la entrega y se acordó una nueva fecha',
    description: 'Additional notes about the communication',
  })
  notes?: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['https://example.com/email-evidence.pdf', 'https://example.com/meeting-notes.pdf'],
    description: 'Document URLs as evidence of communication',
  })
  evidenceDocuments?: string[];
}
