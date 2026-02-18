import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UsePipes,
  Version,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateNoteDto } from '@shared/dtos/notes/create-note.dto';
import { Notes } from '@shared/schemas/notes.schema';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { UpdateNoteDto } from '@shared/dtos/notes/update-note.dto';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';

import { NotesService } from './notes.service';
import { CreateNoteSchema, UpdateNoteSchema } from './joiValidation';

@ApiTags('notes')
@Controller('notes')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Version('1')
  @Post()
  @ApiOperation({
    summary: 'Create a new note',
    description: 'Creates a new note with the given data',
  })
  @ApiBody({ type: CreateNoteDto })
  @ApiResponse({
    status: 201,
    description: 'Note created succefully',
    type: Notes,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(CreateNoteSchema))
  async create(@Body() createNoteDto: CreateNoteDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.notesService.create(createNoteDto, user.id);
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get note by ID',
    description: 'Retrieves a specific note by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Note found',
    type: Notes,
  })
  @ApiResponse({
    status: 404,
    description: 'Note not found',
  })
  async findOne(@Param('id') id: string) {
    return this.notesService.findById(id);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update note',
    description: 'Updates an existing note by its ID',
  })
  @ApiBody({ type: UpdateNoteDto })
  @ApiResponse({
    status: 200,
    description: 'Note updated successfully',
    type: Notes,
  })
  @ApiResponse({
    status: 404,
    description: 'Note not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(UpdateNoteSchema))
  async update(@Param('id') id: string, @Body() updateNoteDto: UpdateNoteDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.notesService.update(id, updateNoteDto, user.id);
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete note',
    description: 'Soft deletes a note by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Note deleted successfully',
    type: Notes,
  })
  @ApiResponse({
    status: 404,
    description: 'Note not found',
  })
  async delete(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.notesService.delete(id, user.id);
  }
}
