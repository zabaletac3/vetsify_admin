import { ApiProperty } from '@nestjs/swagger';
import { CommunicationMedium } from '@shared/enum/communication-medium.enum';

export class DelayCommunicationResponseDto {
  @ApiProperty({
    type: String,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'Unique identifier for the communication record',
  })
  id: string;

  @ApiProperty({
    type: String,
    example: 'Juan Pérez',
    description: 'Contact person name',
  })
  contactName: string;

  @ApiProperty({
    type: String,
    example: 'Gerente de Ventas',
    description: 'Contact person position/role',
  })
  contactPosition: string;

  @ApiProperty({
    type: String,
    example: '+57 300 123 4567',
    description: 'Contact person phone number',
  })
  contactPhone: string;

  @ApiProperty({
    type: String,
    example: 'juan.perez@proveedor.com',
    description: 'Contact person email',
  })
  contactEmail: string;

  @ApiProperty({
    type: Date,
    example: '2024-01-15T10:30:00Z',
    description: 'Date of communication',
  })
  communicationDate: Date;

  @ApiProperty({
    type: String,
    enum: CommunicationMedium,
    example: CommunicationMedium.EMAIL,
    description: 'Communication medium used',
  })
  communicationMedium: CommunicationMedium;

  @ApiProperty({
    type: String,
    example: 'Se discutió el retraso en la entrega y se acordó una nueva fecha',
    description: 'Additional notes about the communication',
  })
  notes?: string;

  @ApiProperty({
    type: [String],
    example: ['https://example.com/email-evidence.pdf', 'https://example.com/meeting-notes.pdf'],
    description: 'Document URLs as evidence of communication',
  })
  evidenceDocuments?: string[];

  @ApiProperty({
    type: String,
    example: '60a9b3b3b3b3b3b3b3b3b3b3',
    description: 'User who recorded this communication',
  })
  recordedBy?: string;

  @ApiProperty({
    type: String,
    example: 'Juan Admin',
    description: 'Name of the user who recorded this communication',
  })
  recordedByName?: string;

  @ApiProperty({
    type: Date,
    example: '2024-01-15T10:30:00Z',
    description: 'When this record was created',
  })
  createdAt: Date;
}
