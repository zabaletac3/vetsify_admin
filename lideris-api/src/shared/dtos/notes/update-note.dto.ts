import { ApiProperty } from '@nestjs/swagger';

export class UpdateNoteDto {
  @ApiProperty({ type: String, required: true, example: 'Note of the purchase order' })
  note: string;
}
