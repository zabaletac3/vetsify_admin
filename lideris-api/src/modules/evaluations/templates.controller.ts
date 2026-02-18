import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  Version,
  UsePipes,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import {
  CreateEvaluationTemplateDto,
  UpdateEvaluationTemplateDto,
} from '@shared/dtos/evaluations/evaluation-template.dto';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { Request } from 'express';

import { TemplatesService } from './templates.service';
import { createEvaluationTemplateSchema, updateEvaluationTemplateSchema } from './joiValidation';

@ApiTags('evaluations')
@ApiBearerAuth('token')
@Controller('evaluations/templates')
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get()
  @Version('1')
  @ApiOperation({ summary: 'Get all evaluation templates' })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'companyId', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Templates retrieved successfully' })
  async getTemplates(
    @Query()
    filters: {
      entityType?: string;
      companyId?: string;
      isActive?: boolean;
      type?: string;
      limit?: number;
      skip?: number;
    },
  ) {
    return this.templatesService.getTemplates(filters);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({ summary: 'Get template by ID' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiResponse({ status: 200, description: 'Template retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async getTemplateById(@Param('id') id: string) {
    return this.templatesService.getTemplateById(id);
  }

  @Get('entity/:entityType')
  @Version('1')
  @ApiOperation({ summary: 'Get available templates for entity type' })
  @ApiParam({
    name: 'entityType',
    enum: ['Supplier', 'User', 'Product', 'Service', 'PurchaseOrder'],
  })
  @ApiResponse({ status: 200, description: 'Templates retrieved successfully' })
  async getTemplatesForEntityType(@Param('entityType') entityType: string) {
    return this.templatesService.getTemplatesByEntityType(entityType);
  }

  @Post()
  @Version('1')
  @ApiOperation({ summary: 'Create a new evaluation template' })
  @ApiResponse({ status: 201, description: 'Template created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @UsePipes(new JoiValidationPipe(createEvaluationTemplateSchema))
  async createTemplate(@Body() createDto: CreateEvaluationTemplateDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.templatesService.createTemplate(createDto, user.id);
  }

  @Patch(':id')
  @Version('1')
  @ApiOperation({ summary: 'Update an existing template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiResponse({ status: 200, description: 'Template updated successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  @UsePipes(new JoiValidationPipe(updateEvaluationTemplateSchema))
  async updateTemplate(
    @Param('id') id: string,
    @Body() updateDto: UpdateEvaluationTemplateDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.templatesService.updateTemplate(id, updateDto, user.id);
  }

  @Delete(':id')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a template (soft delete)' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiQuery({ name: 'reason', required: false, description: 'Reason for deletion' })
  @ApiResponse({ status: 204, description: 'Template deleted successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async deleteTemplate(
    @Param('id') id: string,
    @Query('reason') reason?: string,
    @Req() req?: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    await this.templatesService.deleteTemplate(id, user.id, reason);
  }

  @Post(':id/duplicate')
  @Version('1')
  @ApiOperation({ summary: 'Duplicate an existing template' })
  @ApiParam({ name: 'id', description: 'Template ID' })
  @ApiResponse({ status: 201, description: 'Template duplicated successfully' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  async duplicateTemplate(
    @Param('id') id: string,
    @Body() body: { name: string },
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.templatesService.duplicateTemplate(id, body.name, user.id);
  }

  @Get('statistics')
  @Version('1')
  @ApiOperation({ summary: 'Get template statistics' })
  @ApiQuery({ name: 'companyId', required: false })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getTemplateStats(@Query('companyId') companyId?: string) {
    return this.templatesService.getTemplateStats(companyId);
  }
}
