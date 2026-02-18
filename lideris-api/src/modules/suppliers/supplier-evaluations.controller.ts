import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Param,
  Body,
  Request,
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
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { EvaluationStatus } from '@shared/enum/evaluation.enum';

import { SupplierEvaluationsService } from './supplier-evaluations.service';
import {
  CreatePurchaseOrderEvaluationDto,
  RespondSupplierEvaluationDto,
  StartSupplierEvaluationDto,
  SupplierEvaluationsFiltersDto,
  SupplierEvaluationStatsDto,
  SupplierEvaluationStatsDtoWithPagination,
} from './dtos/supplier-evaluation.dto';
import {
  respondSupplierEvaluationSchema,
  startSupplierEvaluationSchema,
  supplierEvaluationsFiltersSchema,
} from './joiValidation';

@ApiTags('suppliers')
@ApiBearerAuth()
@Controller('suppliers')
export class SupplierEvaluationsController {
  constructor(private readonly supplierEvaluationsService: SupplierEvaluationsService) {}

  @Get('evaluations/template')
  @Version('1')
  @ApiOperation({ summary: 'Get active evaluation template for suppliers' })
  @ApiResponse({ status: 200, description: 'Template retrieved successfully' })
  @ApiResponse({ status: 404, description: 'No active template found' })
  async getActiveTemplate() {
    return this.supplierEvaluationsService.getActiveTemplate();
  }

  @Get(':id/evaluations/current')
  @Version('1')
  @ApiOperation({ summary: 'Get current active evaluation for a supplier' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiResponse({ status: 200, description: 'Current evaluation retrieved successfully' })
  @ApiResponse({ status: 404, description: 'No active evaluation found' })
  async getCurrentEvaluation(@Param('id') supplierId: string) {
    return this.supplierEvaluationsService.getCurrentEvaluation(supplierId);
  }

  @Post(':id/evaluations/start')
  @Version('1')
  @ApiOperation({ summary: 'Start a new evaluation for a supplier' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiResponse({ status: 201, description: 'Evaluation started successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - supplier already has active evaluation' })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  @UsePipes(new JoiValidationPipe(startSupplierEvaluationSchema))
  async startEvaluation(
    @Param('id') supplierId: string,
    @Body() body: StartSupplierEvaluationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = body.userId || req.user._id.toString();
    // Get companyId from supplier
    const supplier = await this.supplierEvaluationsService['supplierModel'].findById(supplierId);
    const companyId = supplier?.companyId?.toString() || 'default-company-id';

    return this.supplierEvaluationsService.startEvaluation(supplierId, userId, companyId);
  }

  @Patch(':id/evaluations/:evaluationId/respond')
  @Version('1')
  @ApiOperation({ summary: 'Respond to a supplier evaluation' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiParam({ name: 'evaluationId', description: 'Evaluation ID' })
  @ApiResponse({ status: 200, description: 'Evaluation completed successfully' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - evaluation not active or invalid responses',
  })
  @ApiResponse({ status: 404, description: 'Evaluation not found' })
  @UsePipes(new JoiValidationPipe(respondSupplierEvaluationSchema))
  async respondToEvaluation(
    @Param('id') supplierId: string,
    @Param('evaluationId') evaluationId: string,
    @Body() body: RespondSupplierEvaluationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id.toString();

    return this.supplierEvaluationsService.respondToEvaluation(
      evaluationId,
      body.responses,
      userId,
      body.comments,
    );
  }

  @Post(':id/evaluations/purchase-order/:purchaseOrderId')
  @Version('1')
  @ApiOperation({ summary: 'Create evaluation for a specific purchase order' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiParam({ name: 'purchaseOrderId', description: 'Purchase Order ID' })
  @ApiResponse({ status: 201, description: 'Evaluation created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - evaluation already exists' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @UsePipes(new JoiValidationPipe(respondSupplierEvaluationSchema))
  async createPurchaseOrderEvaluation(
    @Param('id') supplierId: string,
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() body: CreatePurchaseOrderEvaluationDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id.toString();

    return this.supplierEvaluationsService.createPurchaseOrderEvaluation(
      purchaseOrderId,
      supplierId,
      userId,
      body.responses,
      body.comments,
    );
  }

  @Get(':id/evaluations')
  @Version('1')
  @ApiOperation({ summary: 'Get all evaluations for a supplier' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'archived', 'deleted'] })
  @ApiQuery({ name: 'purchaseOrderId', required: false, type: String })
  @ApiQuery({ name: 'purchaseOrderSerial', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Evaluations retrieved successfully' })
  @UsePipes(new JoiValidationPipe(supplierEvaluationsFiltersSchema))
  async getSupplierEvaluations(
    @Param('id') supplierId: string,
    @Query() filters: SupplierEvaluationsFiltersDto,
  ) {
    const options = {
      limit: filters.limit,
      skip: filters.skip,
      status: filters.status as EvaluationStatus,
      purchaseOrderId: filters.purchaseOrderId,
      purchaseOrderSerial: filters.purchaseOrderSerial,
    };

    return this.supplierEvaluationsService.getSupplierEvaluations(supplierId, options);
  }

  @Get(':id/evaluations/stats')
  @Version('1')
  @ApiOperation({ summary: 'Get evaluation statistics for a supplier' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: SupplierEvaluationStatsDto,
  })
  async getSupplierStats(
    @Param('id') supplierId: string,
    @Query() filters: SupplierEvaluationStatsDtoWithPagination,
  ) {
    return this.supplierEvaluationsService.getSupplierStats(supplierId, filters);
  }

  @Get('evaluations/summary')
  @Version('1')
  @ApiOperation({ summary: 'Get summary of all suppliers with active evaluations' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'skip', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Summary retrieved successfully' })
  async getSuppliersEvaluationSummary(
    @Query()
    options: {
      limit?: number;
      skip?: number;
    },
  ) {
    // This would require additional implementation in the service
    // For now, return a simple message
    return {
      message: 'This endpoint needs to be implemented with supplier population',
      options,
    };
  }

  @Get(':id/evaluations/purchase-orders/performance')
  @Version('1')
  @ApiOperation({ summary: 'Get supplier performance across purchase orders' })
  @ApiParam({ name: 'id', description: 'Supplier ID' })
  @ApiResponse({
    status: 200,
    description: 'Purchase order performance retrieved successfully',
    type: 'object',
  })
  async getPurchaseOrderPerformance(@Param('id') supplierId: string) {
    return this.supplierEvaluationsService.getSupplierPurchaseOrderPerformance(supplierId);
  }
}
