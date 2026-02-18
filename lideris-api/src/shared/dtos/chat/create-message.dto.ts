import { ApiProperty } from '@nestjs/swagger';
import { ChatMessageType } from '@shared/enum/chat.enum';

export class CreateMessageDto {
  @ApiProperty({
    description: 'The id of the room',
    example: '123',
  })
  roomId: string;

  @ApiProperty({
    description: 'The text of the message',
    example: 'Hello, how are you?',
  })
  text: string;

  @ApiProperty({
    type: String,
    required: true,
    enum: ChatMessageType,
    description: 'The type of the message',
    example: ChatMessageType.TEXT,
  })
  typeMessage: ChatMessageType;
}
