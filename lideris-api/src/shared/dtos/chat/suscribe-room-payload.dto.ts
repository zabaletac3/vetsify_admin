import { ApiProperty } from '@nestjs/swagger';
import { ChatRoomType } from '@shared/enum/chat.enum';

export class SuscribeRoomPayloadDto {
  @ApiProperty({
    type: String,
    enum: ChatRoomType,
    description: 'The type of the chat',
    example: ChatRoomType.PUBLIC,
  })
  chatType: ChatRoomType;
}
