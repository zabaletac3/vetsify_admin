import { ApiProperty } from '@nestjs/swagger';
import { ObjectId } from 'mongoose';

export class SurgicalDescriptionDto {
  @ApiProperty({
    description: 'Folio number of the surgical description',
    example: 12345,
  })
  folioNumber: number;

  @ApiProperty({
    description: 'Surgery date',
    example: '2024-03-20',
  })
  date: Date;

  @ApiProperty({
    description: 'Service performed',
    example: 'General Surgery',
  })
  service: string;

  @ApiProperty({
    description: 'Procedure code',
    example: 1001,
  })
  code: number;

  @ApiProperty({
    description: 'Doctor ID',
    example: '507f1f77bcf86cd799439011',
  })
  doctorId: ObjectId;

  @ApiProperty({
    description: 'Surgery start time',
    example: '09:00',
  })
  startTime: string;

  @ApiProperty({
    description: 'Surgery end time',
    example: '11:30',
  })
  endTime: string;

  @ApiProperty({
    description: 'Surgeon name',
    example: 'Dr. John Smith',
  })
  surgeon: string;

  @ApiProperty({
    description: 'Assistant name',
    example: 'Dr. Carlos López',
  })
  assistant: string;

  @ApiProperty({
    description: 'Anesthesiologist name',
    example: 'Dr. Maria Garcia',
  })
  anesthesiologist: string;

  @ApiProperty({
    description: 'Surgical technologist name',
    example: 'Nurse Ana Martinez',
  })
  instrumentalist: string;

  @ApiProperty({
    description: 'Rotating nurse assistant name',
    example: 'Nurse Peter Smith',
  })
  nursingAssistantRotator: string;

  @ApiProperty({
    description: 'Perfusionist name',
    example: 'Tech. Robert Davis',
  })
  perfusionist: string;

  @ApiProperty({
    description: 'Type of anesthesia used',
    example: 'General',
  })
  anesthesiaType: string;

  @ApiProperty({
    description: 'Pre-operative diagnosis',
    example: 'Acute appendicitis',
  })
  preOperativeDiagnosis: string;

  @ApiProperty({
    description: 'Intervention name',
    example: 'Laparoscopic appendectomy',
  })
  interventionName: string;

  @ApiProperty({
    description: 'Tissue sent to histopathology',
    example: 'Cecal appendix',
  })
  histopathologyTissue: string;

  @ApiProperty({
    description: 'Surgical findings',
    example: 'Cecal appendix with signs of acute inflammation',
  })
  findings: string;
}

export class MedicineAndSupplyDto {
  @ApiProperty({
    description: 'Service ID',
    example: 'SRV-001',
  })
  idService: string;

  @ApiProperty({
    description: 'Amount of the service',
    example: 2,
  })
  amount: number;

  @ApiProperty({
    description: 'Service description',
    example: 'Saline solution 1000ml',
  })
  description: string;
}

export class ExpenseSheetDto {
  @ApiProperty({
    description: 'Expense sheet folio number',
    example: 12345,
  })
  folioNumber: number;

  @ApiProperty({
    description: 'Expense registration date',
    example: '2024-03-20',
  })
  date: Date;

  @ApiProperty({
    description: 'Medicines and supplies used',
    type: [MedicineAndSupplyDto],
    example: [
      {
        idService: 'SRV-001',
        amount: 2,
        description: 'Saline solution 1000ml',
      },
      {
        idService: 'SRV-002',
        amount: 3,
        description: 'Syringe 10ml',
      },
    ],
  })
  medicinesAndSupplies: MedicineAndSupplyDto[];
}

export class WebhookReceivedExpensesSheetAndSurgicalDescriptionDto {
  @ApiProperty({
    description: 'Patient name',
    example: 'John Doe',
  })
  patient: string;

  @ApiProperty({
    description: 'Event number',
    example: 'EVT-2024-001',
  })
  eventNumber: string;

  @ApiProperty({
    description: 'Document type',
    example: 'MR',
  })
  documentType: string;

  @ApiProperty({
    description: 'Document number',
    example: 'DOC-2024-001',
  })
  documentNumber: string;

  @ApiProperty({
    description: 'Healthcare provider code',
    example: 1234,
  })
  healthcareProviderId: number;

  @ApiProperty({
    description: 'Surgical description',
    type: () => SurgicalDescriptionDto,
  })
  surgicalDescription: SurgicalDescriptionDto;

  @ApiProperty({
    description: 'Expense sheet',
    type: () => ExpenseSheetDto,
  })
  expenseSheet: ExpenseSheetDto;
}

export class WebhookReceivedExpensesSheetAndSurgicalDescriptionResponseDto {
  @ApiProperty({
    type: String,
    required: true,
    description: 'Message',
    example: 'Webhook received successfully',
  })
  message: string;
}
