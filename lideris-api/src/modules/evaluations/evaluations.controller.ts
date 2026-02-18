import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Param,
  Body,
  Request,
  HttpCode,
  HttpStatus,
  Version,
  UsePipes,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CreateEvaluationDto } from '@shared/dtos/evaluations/create-evaluation.dto';
import { UpdateEvaluationDto } from '@shared/dtos/evaluations/update-evaluation.dto';
import {
  EvaluationFiltersDto,
  EvaluationStatsDto,
} from '@shared/dtos/evaluations/evaluation-stats.dto';
import { AuditAction } from '@shared/enum/evaluation.enum';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';

import { EvaluationsAuditService } from './evaluations-audit.service';
import { EvaluationsCalculatorService } from './evaluations-calculator.service';
import { EvaluationsService } from './evaluations.service';
import {
  createEvaluationSchema,
  updateEvaluationSchema,
  restoreEvaluationVersionSchema,
} from './joiValidation';

@ApiTags('evaluations')
@ApiBearerAuth()
@Controller('evaluations')
export class EvaluationsController {
  constructor(
    private readonly evaluationsService: EvaluationsService,
    private readonly calculatorService: EvaluationsCalculatorService,
    private readonly auditService: EvaluationsAuditService,
  ) {}

  @Post()
  @Version('1')
  @ApiOperation({ summary: 'Create a new evaluation' })
  @ApiResponse({ status: 201, description: 'Evaluation created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Template not found' })
  @UsePipes(new JoiValidationPipe(createEvaluationSchema))
  async createEvaluation(
    @Body() createDto: CreateEvaluationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id.toString();

    return this.evaluationsService.createEvaluation(createDto, userId);
  }

  @Get('entity/:entityType/:entityId')
  @Version('1')
  @ApiOperation({ summary: 'Get evaluations for a specific entity' })
  @ApiParam({
    name: 'entityType',
    enum: ['Supplier', 'User', 'Product', 'Service', 'PurchaseOrder'],
  })
  @ApiParam({ name: 'entityId', description: 'ID of the entity' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'evaluationType', required: false })
  @ApiQuery({ name: 'minScore', required: false, type: Number })
  @ApiQuery({ name: 'maxScore', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Evaluations retrieved successfully' })
  async getEntityEvaluations(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
    @Query() filters: EvaluationFiltersDto,
  ) {
    return this.evaluationsService.getEntityEvaluations(entityType, entityId, filters);
  }

  @Get('entity/:entityType/:entityId/stats')
  @Version('1')
  @ApiOperation({ summary: 'Get evaluation statistics for an entity' })
  @ApiParam({
    name: 'entityType',
    enum: ['Supplier', 'User', 'Product', 'Service', 'PurchaseOrder'],
  })
  @ApiParam({ name: 'entityId', description: 'ID of the entity' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: EvaluationStatsDto,
  })
  async getEntityStats(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
  ) {
    return this.evaluationsService.getEntityEvaluationStats(entityType, entityId);
  }

  @Get('entity/:entityType/:entityId/advanced-stats')
  @Version('1')
  @ApiOperation({ summary: 'Get advanced evaluation statistics for an entity' })
  @ApiParam({
    name: 'entityType',
    enum: ['Supplier', 'User', 'Product', 'Service', 'PurchaseOrder'],
  })
  @ApiParam({ name: 'entityId', description: 'ID of the entity' })
  @ApiQuery({ name: 'startDate', required: false, type: Date })
  @ApiQuery({ name: 'endDate', required: false, type: Date })
  @ApiQuery({ name: 'evaluationType', required: false })
  @ApiResponse({ status: 200, description: 'Advanced statistics retrieved successfully' })
  async getAdvancedStats(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
    @Query()
    filters: {
      startDate?: Date;
      endDate?: Date;
      evaluationType?: string;
    },
  ) {
    return this.calculatorService.getAdvancedStats(entityType, entityId, filters);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({ summary: 'Get evaluation by ID' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiResponse({ status: 200, description: 'Evaluation retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Evaluation not found' })
  async getEvaluationById(@Param('id') id: string) {
    // This would need to be implemented in the service
    throw new Error('Method not implemented yet');
  }

  @Patch(':id')
  @Version('1')
  @ApiOperation({ summary: 'Update an existing evaluation' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiResponse({ status: 200, description: 'Evaluation updated successfully' })
  @ApiResponse({ status: 404, description: 'Evaluation not found' })
  @UsePipes(new JoiValidationPipe(updateEvaluationSchema))
  async updateEvaluation(
    @Param('id') id: string,
    @Body() updateDto: UpdateEvaluationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id.toString();

    return this.evaluationsService.updateEvaluation(id, updateDto, userId);
  }

  @Delete(':id')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an evaluation (soft delete)' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiQuery({ name: 'reason', required: false, description: 'Reason for deletion' })
  @ApiResponse({ status: 204, description: 'Evaluation deleted successfully' })
  @ApiResponse({ status: 404, description: 'Evaluation not found' })
  async deleteEvaluation(
    @Param('id') id: string,
    @Query('reason') reason?: string,
    @Request() req?: AuthenticatedRequest,
  ) {
    const userId = req?.user?._id.toString();

    await this.evaluationsService.deleteEvaluation(id, userId, reason);
  }

  @Post(':id/recalculate')
  @Version('1')
  @ApiOperation({ summary: 'Recalculate entity averages after evaluation changes' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiResponse({ status: 200, description: 'Averages recalculated successfully' })
  async recalculateAverages(@Param('id') id: string) {
    // Get evaluation to find entity info
    const evaluation = await this.evaluationsService['evaluationModel']
      .findById(id)
      .select('entityType entityId');

    if (!evaluation) {
      throw new Error('Evaluation not found');
    }

    await this.calculatorService.updateEntityAverage(
      evaluation.entityType,
      evaluation.entityId.toString(),
    );

    return { message: 'Averages recalculated successfully' };
  }

  // Audit endpoints
  @Get(':id/audit')
  @Version('1')
  @ApiOperation({ summary: 'Get audit history for an evaluation' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({
    name: 'action',
    required: false,
    enum: ['CREATED', 'UPDATED', 'DELETED', 'RESTORED'],
  })
  @ApiResponse({ status: 200, description: 'Audit history retrieved successfully' })
  async getAuditHistory(
    @Param('id') id: string,
    @Query()
    options: {
      limit?: number;
      offset?: number;
      action?: AuditAction;
    },
  ) {
    return this.auditService.getEvaluationHistory(id, options);
  }

  @Post(':id/audit/:auditId/restore')
  @Version('1')
  @ApiOperation({ summary: 'Restore evaluation to a previous version' })
  @ApiParam({ name: 'id', description: 'Evaluation ID' })
  @ApiParam({ name: 'auditId', description: 'Audit record ID' })
  @ApiResponse({ status: 200, description: 'Evaluation restored successfully' })
  @UsePipes(new JoiValidationPipe(restoreEvaluationVersionSchema))
  async restoreEvaluationVersion(
    @Param('id') id: string,
    @Param('auditId') auditId: string,
    @Body() body: { reason?: string },
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id.toString();

    return this.auditService.restoreEvaluationVersion(id, auditId, userId, body.reason);
  }

  @Get('audit/statistics')
  @Version('1')
  @ApiOperation({ summary: 'Get audit statistics' })
  @ApiQuery({ name: 'startDate', required: false, type: Date })
  @ApiQuery({ name: 'endDate', required: false, type: Date })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'companyId', required: false })
  @ApiResponse({ status: 200, description: 'Audit statistics retrieved successfully' })
  async getAuditStatistics(
    @Query() filters: { startDate?: Date; endDate?: Date; entityType?: string; companyId?: string },
  ) {
    return this.auditService.getAuditStatistics(filters);
  }

  @Get('audit/export')
  @Version('1')
  @ApiOperation({ summary: 'Export audit logs' })
  @ApiQuery({
    name: 'format',
    required: false,
    enum: ['json', 'csv'],
    description: 'Export format',
  })
  @ApiQuery({ name: 'startDate', required: false, type: Date })
  @ApiQuery({ name: 'endDate', required: false, type: Date })
  @ApiQuery({ name: 'entityType', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({
    name: 'action',
    required: false,
    enum: ['CREATED', 'UPDATED', 'DELETED', 'RESTORED'],
  })
  @ApiResponse({ status: 200, description: 'Audit logs exported successfully' })
  async exportAuditLogs(
    @Query('format') format: 'json' | 'csv' = 'json',
    @Query()
    filters: {
      startDate?: Date;
      endDate?: Date;
      entityType?: string;
      userId?: string;
      action?: AuditAction;
    },
  ) {
    return this.auditService.exportAuditLogs(filters, format);
  }

  @Get('audit/user/:userId')
  @Version('1')
  @ApiOperation({ summary: 'Get user evaluation activity' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'startDate', required: false, type: Date })
  @ApiQuery({ name: 'endDate', required: false, type: Date })
  @ApiResponse({ status: 200, description: 'User activity retrieved successfully' })
  async getUserActivity(
    @Param('userId') userId: string,
    @Query()
    options: {
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    return this.auditService.getUserEvaluationActivity(userId, options);
  }
}
