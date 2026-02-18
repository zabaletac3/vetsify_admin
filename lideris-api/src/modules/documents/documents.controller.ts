import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UsePipes,
  Version,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateDocumentDto } from '@shared/dtos/documents/create-document.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';
import { Document } from '@shared/schemas/document.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { UpdateDocumentDto } from '@shared/dtos/documents/update-document.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { createDocumentSchema, updateDocumentSchema } from './joiValidation';
import { DocumentsService } from './documents.service';

@ApiTags('documents')
@Controller('documents')
@ApiBearerAuth()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Version('1')
  @Post()
  @ApiOperation({
    summary: 'Create a new document',
    description: 'Creates a new document with the given data',
  })
  @ApiBody({ type: CreateDocumentDto })
  @ApiResponse({
    status: 201,
    description: 'Document created succefully',
    type: Document,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(createDocumentSchema))
  async create(@Body() createDocumentDto: CreateDocumentDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.documentsService.create(createDocumentDto, user.id);
  }

  @Version('1')
  @Get()
  @ApiOperation({
    summary: 'Get all documents',
    description: 'Retrieves all documents',
  })
  @ApiPaginatedResponse(Document)
  @ApiQuery({
    name: 'pagination',
    type: PaginationDto,
    required: true,
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found',
  })
  async findAll(@Query() pagination: PaginationDto) {
    return this.documentsService.findAll(pagination);
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get document by ID',
    description: 'Retrieves a specific document by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Document found',
    type: Document,
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found',
  })
  async findOne(@Param('id') id: string) {
    return this.documentsService.findOne(id);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update note',
    description: 'Updates an existing note by its ID',
  })
  @ApiBody({ type: UpdateDocumentDto })
  @ApiResponse({
    status: 200,
    description: 'Document updated successfully',
    type: Document,
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(updateDocumentSchema))
  async update(@Param('id') id: string, @Body() updateDocumentDto: UpdateDocumentDto) {
    return this.documentsService.update(id, updateDocumentDto);
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete document',
    description: 'Soft deletes a document by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Document deleted successfully',
    type: Document,
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found',
  })
  async delete(@Param('id') id: string) {
    return this.documentsService.remove(id);
  }
}
