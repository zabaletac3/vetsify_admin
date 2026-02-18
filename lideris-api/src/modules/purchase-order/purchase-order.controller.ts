import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  Version,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { CreatePurchaseOrderDto } from '@shared/dtos/purchase-order/create-purchase-order.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationPurchaseOrderDto from '@shared/dtos/purchase-order/pagination-purchase-order.dto';
import { PurchaseOrder } from '@shared/schemas/purchase-order.schema';
import { UpdatePurchaseOrderDto } from '@shared/dtos/purchase-order/update-purchase-order.dto';
import { PurchaseOrderByIdDto } from '@shared/dtos/purchase-order/purchase-order-by-id.dto';
import { SubPaginationPurchaseOrderDto } from '@shared/dtos/purchase-order/sub-pagination-purchase-order.dto';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { AbacFilter } from '@shared/decorators/abac-filter.decorator';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import { PurchaseOrderSummary } from '@shared/interfaces/purchase-order-summary.interface';
import { CreateReceptionPurchaseOrderDto } from '@shared/dtos/purchase-order/create-reception-purchase-order.dto';
import { AddDelayCommunicationDto } from '@shared/dtos/purchase-order/add-delay-communication.dto';
import { DelayCommunicationResponseDto } from '@shared/dtos/purchase-order/delay-communication-response.dto';
import { ConfirmDeliveryReceptionDto } from '@shared/dtos/purchase-order/confirm-delivery-reception.dto';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { DelayedOrdersOperationType } from '@shared/interfaces/delayed-orders-operation.interface';
import { DelayedOrdersHandle } from '@shared/dtos/purchase-order/delayed-orders-handle.dto';
import { DeliverOrderDto } from '@shared/dtos/purchase-order/deliver-order.dto';
import { PurchaseOrderMetricsDto } from '@shared/dtos/purchase-order/purchase-order-metrics.dto';
import { PurchaseOrderMetricsResponseDto } from '@shared/dtos/purchase-order/purchase-order-metrics-response.dto';
import { AuthorizedGuard } from '@shared/guards/authorized.guard';
import { Authorized } from '@shared/decorators';

import {
  CreatePurchaseOrderSchema,
  ReceptionPurchaseOrderEventSchema,
  UpdatePurchaseOrderSchema,
} from './joiValidation';
import { PurchaseOrderService } from './purchase-order.service';
import { DelayedOrdersSchedulerService } from './delayed-orders-scheduler.service';
import { DelayedOrdersCronService } from './delayed-orders-cron.service';
import { DelayedOrdersUnifiedService } from './delayed-orders-unified.service';
import { CreatePurchaseOrderService } from './create-purchase-order.service';

@ApiTags('purchase-order')
@Controller('purchase-order')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class PurchaseOrderController {
  constructor(
    private readonly purchaseOrderService: PurchaseOrderService,
    private readonly delayedOrdersSchedulerService: DelayedOrdersSchedulerService,
    private readonly delayedOrdersCronService: DelayedOrdersCronService,
    private readonly delayedOrdersUnifiedService: DelayedOrdersUnifiedService,
    private readonly createPurchaseOrderService: CreatePurchaseOrderService,
  ) {}

  @Version('1')
  @Post()
  @ApiOperation({
    summary: 'Create purchase order',
    description: 'Creates a new purchase order in the system',
  })
  @ApiBody({ type: CreatePurchaseOrderDto })
  @ApiResponse({
    status: 201,
    description: 'Purchase order created successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UseGuards(AuthorizedGuard)
  @Authorized()
  @UsePipes(new JoiValidationPipe(CreatePurchaseOrderSchema))
  async create(@Body() createPurchaseOrderDto: CreatePurchaseOrderDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.createPurchaseOrderService.create(createPurchaseOrderDto, user?.id);
  }

  @Version('1')
  @Post(':purchaseRequestId/purchase-request')
  @ApiOperation({
    summary: 'Create purchase order by purchase request',
    description: 'Creates a new purchase order in the system by purchase request',
  })
  @ApiBody({ type: CreatePurchaseOrderDto })
  @ApiResponse({
    status: 201,
    description: 'Purchase order created successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(CreatePurchaseOrderSchema))
  async createByPurchaseRequest(
    @Param('purchaseRequestId') purchaseRequestId: string,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseOrderService.createByPurchaseRequest(purchaseRequestId, user?.id);
  }

  @Version('1')
  @Post('reception/:purchaseOrderId')
  @ApiOperation({
    summary: 'Create reception purchase order',
    description: 'Creates a new reception purchase order in the system',
  })
  @ApiBody({ type: CreateReceptionPurchaseOrderDto })
  @ApiResponse({ status: 201, description: 'Reception purchase order created successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request - Invalid input data' })
  @UsePipes(new JoiValidationPipe(ReceptionPurchaseOrderEventSchema))
  async createReceptionPurchaseOrder(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() createReceptionPurchaseOrderDto: CreateReceptionPurchaseOrderDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.createReceptionPurchaseOrder(
      purchaseOrderId,
      createReceptionPurchaseOrderDto,
      req.user,
    );
  }

  @Version('1')
  @Get()
  @ApiOperation({
    summary: 'Get all purchase orders',
    description: 'Retrieves a paginated list of purchase orders with filtering options',
  })
  @ApiPaginatedResponse(PurchaseOrder)
  @ApiQuery({
    name: 'pagination',
    type: PaginationDto,
    required: true,
    description: 'The pagination',
  })
  async findAll(
    @Query() paginationDto: PaginationPurchaseOrderDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ) {
    return this.purchaseOrderService.findAll(paginationDto, abacFilters);
  }

  @Version('1')
  @Get('summary')
  @ApiOperation({
    summary: 'Get purchase orders summary',
    description:
      'Gets a summary of purchase orders by status (new, delayed, readyForApproval, rejected)',
  })
  @ApiResponse({
    status: 200,
    description: 'Summary of purchase orders by status',
    schema: {
      type: 'object',
      properties: {
        new: {
          type: 'number',
          description: 'Count of new purchase orders (includes new, onReview, received, delivered)',
        },
        delayed: {
          type: 'number',
          description: 'Count of delayed purchase orders',
        },
        readyForApproval: {
          type: 'number',
          description: 'Count of purchase orders ready for approval (includes approved)',
        },
        rejected: {
          type: 'number',
          description: 'Count of rejected purchase orders (includes cancelled)',
        },
        total: {
          type: 'number',
          description: 'Total count of all purchase orders',
        },
      },
    },
  })
  async getSummary(@AbacFilter() abacFilters: AbacFilterInterface): Promise<PurchaseOrderSummary> {
    return this.purchaseOrderService.getSummary(abacFilters);
  }

  @Version('1')
  @Get('metrics')
  @ApiOperation({
    summary: 'Obtener métricas de órdenes de compra',
    description:
      'Obtiene métricas detalladas de órdenes de compra con filtros por fechas, estados, departamentos y áreas',
  })
  @ApiResponse({
    status: 200,
    description: 'Métricas de órdenes de compra obtenidas exitosamente',
    type: PurchaseOrderMetricsResponseDto,
  })
  @ApiQuery({
    name: 'startDate',
    type: Date,
    required: false,
    description: 'Fecha de inicio del período (formato ISO)',
  })
  @ApiQuery({
    name: 'endDate',
    type: Date,
    required: false,
    description: 'Fecha de fin del período (formato ISO)',
  })
  @ApiQuery({
    name: 'departmentId',
    type: String,
    required: false,
    description: 'ID del departamento para filtrar',
  })
  @ApiQuery({
    name: 'areaId',
    type: String,
    required: false,
    description: 'ID del área para filtrar',
  })
  @ApiQuery({
    name: 'status',
    type: String,
    required: false,
    description: 'Estado de la orden de compra para filtrar',
  })
  async getPurchaseOrderMetrics(
    @Query() purchaseOrderMetricsDto: PurchaseOrderMetricsDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ): Promise<PurchaseOrderMetricsResponseDto> {
    return this.purchaseOrderService.getPurchaseOrderMetrics(purchaseOrderMetricsDto, abacFilters);
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get purchase order by ID with pagination',
    description: 'Retrieves a specific purchase order by its ID with paginated history and items',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase order found',
    type: PurchaseOrderByIdDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  async findOne(@Param('id') id: string, @Query() subPaginationDto: SubPaginationPurchaseOrderDto) {
    return this.purchaseOrderService.findOne(id, subPaginationDto);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update purchase order',
    description: 'Updates an existing purchase order by its ID',
  })
  @ApiBody({ type: UpdatePurchaseOrderDto })
  @ApiResponse({
    status: 200,
    description: 'Purchase order updated successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(UpdatePurchaseOrderSchema))
  async update(
    @Param('id') id: string,
    @Body() updatePurchaseOrderDto: UpdatePurchaseOrderDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseOrderService.update(id, updatePurchaseOrderDto, user?.id);
  }
  @Version('1')
  @ApiOperation({
    summary: 'Supplier authorization request',
  })
  @ApiResponse({
    status: 200,
    description: 'Supplier authorization request notification sent',
  })
  @Post(':purchaseOrderId/:supplierId/supplier-authorization-request')
  async supplierAuthorizationRequest(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Param('supplierId') supplierId: string,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseOrderService.supplierAuthorizationRequest(
      purchaseOrderId,
      supplierId,
      user?.id,
    );
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete purchase order',
    description: 'Soft deletes a purchase order by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase order deleted successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  async delete(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.purchaseOrderService.remove(id, user?.id);
  }

  // ==========================================
  // DELAYED ORDERS MANAGEMENT (UNIFIED)
  // ==========================================

  @Version('1')
  @Get('delayed-orders/operations')
  @ApiOperation({
    summary: 'Get available delayed orders operations',
    description: 'Gets information about available operation types for delayed orders',
  })
  @ApiResponse({
    status: 200,
    description: 'Available operations retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: Object.values(DelayedOrdersOperationType),
            description: 'Operation type',
          },
          description: { type: 'string', description: 'Operation description' },
          requiredParams: {
            type: 'array',
            items: { type: 'string' },
            description: 'Required parameters',
          },
          optionalParams: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional parameters',
          },
        },
      },
    },
  })
  async getAvailableOperations() {
    return this.delayedOrdersUnifiedService.getAvailableOperations();
  }

  @Version('1')
  @Post('delayed-orders/handle')
  @ApiOperation({
    summary: 'Handle delayed orders operations',
    description:
      'Handles delayed orders operations using action-based pattern:\n' +
      '- When action is `check`, `companyId` is optional (checks all companies if not provided).\n' +
      '- When action is `schedule`, `companyId` is required.\n' +
      '- When action is `schedule-multiple`, `companyIds` array is required.\n' +
      '- When action is `schedule-recurring`, `companyId` is required.\n' +
      '- When action is `trigger-daily`, no additional parameters are required.\n' +
      '- When action is `trigger-frequent`, no additional parameters are required.',
  })
  @ApiResponse({
    status: 200,
    description:
      '✅ Successful response depending on action:\n' +
      '- `check`: Returns verification results with updated orders count and details\n' +
      '- `schedule`: Returns scheduling confirmation with execution time\n' +
      '- `schedule-multiple`: Returns array of scheduled tasks for each company\n' +
      '- `schedule-recurring`: Returns recurring schedule configuration\n' +
      '- `trigger-daily`: Returns daily check execution confirmation\n' +
      '- `trigger-frequent`: Returns frequent check execution confirmation',
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '**For `schedule` and `schedule-recurring`:**\n' +
      '- Missing required `companyId` parameter\n' +
      '- Invalid `companyId` format\n' +
      '- Invalid `delayMinutes` or `intervalMinutes` values\n\n' +
      '**For `schedule-multiple`:**\n' +
      '- Missing required `companyIds` array\n' +
      '- Empty `companyIds` array\n' +
      '- Invalid company IDs in array\n\n' +
      '**For all actions:**\n' +
      '- Invalid action type\n' +
      '- Invalid parameter values (negative numbers, etc.)',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Company with given ID was not found (for scheduling operations)',
  })
  @ApiResponse({
    status: 422,
    description: '❌ Unprocessable Entity – Unknown action passed in the request',
  })
  @ApiResponse({
    status: 500,
    description: '❌ Internal Server Error – Error executing operation or service unavailable',
  })
  async handleDelayedOrders(@Body() delayedOrdersHandle: DelayedOrdersHandle) {
    return this.delayedOrdersUnifiedService.handleDelayedOrders(delayedOrdersHandle);
  }

  @Version('1')
  @Get('delayed-orders-stats/:companyId')
  @ApiOperation({
    summary: 'Get delayed orders statistics',
    description: 'Gets detailed statistics of delayed purchase orders for a specific company',
  })
  @ApiResponse({
    status: 200,
    description: 'Delayed orders statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalDelayed: { type: 'number', description: 'Total delayed orders' },
        averageDelayDays: { type: 'number', description: 'Average delay days' },
        mostDelayedOrder: {
          type: 'object',
          nullable: true,
          properties: {
            orderId: { type: 'string' },
            serial: { type: 'string' },
            daysOverdue: { type: 'number' },
            estimatedDelivery: { type: 'string', format: 'date-time' },
          },
        },
        delayedByDays: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              daysRange: { type: 'string' },
              count: { type: 'number' },
            },
          },
        },
      },
    },
  })
  async getDelayedOrdersStats(@Param('companyId') companyId: string) {
    return this.purchaseOrderService.getDelayedOrdersStats(companyId);
  }

  @Version('1')
  @Get('cron-status')
  @ApiOperation({
    summary: 'Get cron jobs status',
    description: 'Gets information about the scheduled cron jobs for delayed orders checking',
  })
  @ApiResponse({
    status: 200,
    description: 'Cron jobs status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        cronJobs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              schedule: { type: 'string' },
              description: { type: 'string' },
              nextExecution: { type: 'string', format: 'date-time' },
            },
          },
        },
        status: { type: 'string' },
        timestamp: { type: 'string', format: 'date-time' },
      },
    },
  })
  async getCronStatus() {
    return {
      cronJobs: [
        {
          name: 'Daily Check',
          schedule: '0 6 * * *',
          description: 'Runs every day at 6:00 AM',
          nextExecution: 'Next day at 6:00 AM',
        },
        {
          name: 'Frequent Check',
          schedule: '0 */6 * * *',
          description: 'Runs every 6 hours',
          nextExecution: 'Next 6-hour interval',
        },
        {
          name: 'Weekly Report',
          schedule: '0 8 * * 1',
          description: 'Runs every Monday at 8:00 AM',
          nextExecution: 'Next Monday at 8:00 AM',
        },
        {
          name: 'Business Hours Check',
          schedule: '0 8-18 * * 1-5',
          description: 'Runs every hour from 8 AM to 6 PM, Monday to Friday',
          nextExecution: 'Next business hour',
        },
        {
          name: 'Peak Hours Check',
          schedule: '0,30 9-17 * * 1-5',
          description: 'Runs every 30 minutes from 9 AM to 5 PM, Monday to Friday',
          nextExecution: 'Next 30-minute interval during peak hours',
        },
      ],
      status: 'Active',
      timestamp: new Date().toISOString(),
    };
  }

  // ==========================================
  // DELAY COMMUNICATION MANAGEMENT
  // ==========================================

  @Version('1')
  @Post(':purchaseOrderId/delay-communications')
  @ApiOperation({
    summary: 'Add delay communication record',
    description: 'Adds a communication record for a delayed purchase order',
  })
  @ApiBody({ type: AddDelayCommunicationDto })
  @ApiResponse({
    status: 201,
    description: 'Delay communication record added successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  async addDelayCommunication(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() addDelayCommunicationDto: AddDelayCommunicationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.addDelayCommunication(
      purchaseOrderId,
      addDelayCommunicationDto,
      req.user._id,
    );
  }

  @Version('1')
  @Get(':purchaseOrderId/delay-communications')
  @ApiOperation({
    summary: 'Get delay communications',
    description: 'Gets all delay communication records for a specific purchase order',
  })
  @ApiResponse({
    status: 200,
    description: 'Delay communications retrieved successfully',
    type: [DelayCommunicationResponseDto],
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  async getDelayCommunications(@Param('purchaseOrderId') purchaseOrderId: string) {
    return this.purchaseOrderService.getDelayCommunications(purchaseOrderId);
  }

  @Version('1')
  @Patch(':purchaseOrderId/delay-communications/:communicationId')
  @ApiOperation({
    summary: 'Update delay communication record',
    description: 'Updates a specific delay communication record',
  })
  @ApiBody({ type: AddDelayCommunicationDto })
  @ApiResponse({
    status: 200,
    description: 'Delay communication record updated successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order or communication record not found',
  })
  async updateDelayCommunication(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Param('communicationId') communicationId: string,
    @Body() updateData: Partial<AddDelayCommunicationDto>,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.updateDelayCommunication(
      purchaseOrderId,
      communicationId,
      updateData,
      req.user._id,
    );
  }

  @Version('1')
  @Delete(':purchaseOrderId/delay-communications/:communicationId')
  @ApiOperation({
    summary: 'Remove delay communication record',
    description: 'Removes a specific delay communication record',
  })
  @ApiResponse({
    status: 200,
    description: 'Delay communication record removed successfully',
    type: PurchaseOrder,
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order or communication record not found',
  })
  async removeDelayCommunication(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Param('communicationId') communicationId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.removeDelayCommunication(
      purchaseOrderId,
      communicationId,
      req.user._id,
    );
  }

  @Version('1')
  @Get('delay-communications/stats/:companyId')
  @ApiOperation({
    summary: 'Get delay communication statistics',
    description: 'Gets statistics about delay communications for a specific company',
  })
  @ApiResponse({
    status: 200,
    description: 'Delay communication statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalCommunications: { type: 'number', description: 'Total number of communications' },
        communicationsByMedium: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              medium: {
                type: 'string',
                enum: [
                  'email',
                  'phone',
                  'whatsapp',
                  'teams',
                  'zoom',
                  'meeting',
                  'letter',
                  'fax',
                  'other',
                ],
              },
              count: { type: 'number' },
            },
          },
        },
        recentCommunications: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              purchaseOrderId: { type: 'string' },
              serial: { type: 'string' },
              contactName: { type: 'string' },
              communicationDate: { type: 'string', format: 'date-time' },
              medium: { type: 'string' },
            },
          },
        },
      },
    },
  })
  async getDelayCommunicationStats(@Param('companyId') companyId: string) {
    return this.purchaseOrderService.getDelayCommunicationStats(companyId);
  }

  // ==========================================
  // ORDER CANCELLATION AND RESCHEDULING
  // ==========================================

  // @Version('1')
  // @Post(':purchaseOrderId/cancel')
  // @ApiOperation({
  //   summary: 'Cancel purchase order',
  //   description: 'Cancels a purchase order with reason and additional observations',
  // })
  // @ApiBody({ type: CancelOrderDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Purchase order cancelled successfully',
  //   type: PurchaseOrder,
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Cannot cancel order (already delivered or cancelled)',
  // })
  // async cancelOrder(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Body() cancelOrderDto: CancelOrderDto,
  //   @Req() req: AuthenticatedRequest,
  // ) {
  //   return this.purchaseOrderService.cancelOrder(purchaseOrderId, cancelOrderDto, req.user._id);
  // }

  // @Version('1')
  // @Post(':purchaseOrderId/reschedule')
  // @ApiOperation({
  //   summary: 'Reschedule delivery date',
  //   description:
  //     'Reschedules the delivery date for a purchase order and updates status accordingly',
  // })
  // @ApiBody({ type: RescheduleDeliveryDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Delivery date rescheduled successfully',
  //   type: PurchaseOrder,
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Cannot reschedule order (already delivered or cancelled)',
  // })
  // async rescheduleDelivery(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Body() rescheduleDeliveryDto: RescheduleDeliveryDto,
  //   @Req() req: AuthenticatedRequest,
  // ) {
  //   return this.purchaseOrderService.rescheduleDelivery(
  //     purchaseOrderId,
  //     rescheduleDeliveryDto,
  //     req.user._id,
  //   );
  // }

  @Version('1')
  @Get('modifiable-orders/:companyId')
  @ApiOperation({
    summary: 'Get modifiable orders',
    description: 'Gets orders that can be cancelled or rescheduled for a specific company',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifiable orders retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        cancellableOrders: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              _id: { type: 'string' },
              serial: { type: 'string' },
              status: { type: 'string' },
              estimatedDelivery: { type: 'string', format: 'date-time' },
              totalAmount: { type: 'number' },
              selectedSupplierId: { type: 'string' },
            },
          },
        },
        reschedulableOrders: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              _id: { type: 'string' },
              serial: { type: 'string' },
              status: { type: 'string' },
              estimatedDelivery: { type: 'string', format: 'date-time' },
              totalAmount: { type: 'number' },
              selectedSupplierId: { type: 'string' },
            },
          },
        },
      },
    },
  })
  async getModifiableOrders(@Param('companyId') companyId: string) {
    return this.purchaseOrderService.getModifiableOrders(companyId);
  }

  @Version('1')
  @Get('modification-stats/:companyId')
  @ApiOperation({
    summary: 'Get order modification statistics',
    description: 'Gets statistics about cancelled and rescheduled orders for a specific company',
  })
  @ApiResponse({
    status: 200,
    description: 'Order modification statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalCancelled: { type: 'number', description: 'Total cancelled orders' },
        totalRescheduled: { type: 'number', description: 'Total rescheduled orders' },
        cancellationReasons: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              reason: { type: 'string' },
              count: { type: 'number' },
            },
          },
        },
        reschedulingTrends: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              month: { type: 'string' },
              rescheduled: { type: 'number' },
              cancelled: { type: 'number' },
            },
          },
        },
      },
    },
  })
  async getOrderModificationStats(@Param('companyId') companyId: string) {
    return this.purchaseOrderService.getOrderModificationStats(companyId);
  }

  // ==========================================
  // SUPPLIER REVIEW REQUEST
  // ==========================================

  // @Version('1')
  // @Get(':purchaseOrderId/validate-supplier/:supplierId')
  // @ApiOperation({
  //   summary: 'Validate supplier for purchase order',
  //   description: 'Validates if a supplier is authorized for a specific purchase order',
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Supplier validation completed successfully',
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       isValid: { type: 'boolean', description: 'Whether supplier is approved' },
  //       supplierStatus: { type: 'string', description: 'Current supplier status' },
  //       requiresReview: { type: 'boolean', description: 'Whether supplier requires review' },
  //       message: { type: 'string', description: 'Validation message' },
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order or supplier not found',
  // })
  // async validateSupplierForPurchaseOrder(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Param('supplierId') supplierId: string,
  // ) {
  //   return this.purchaseOrderService.validateSupplierForPurchaseOrder(purchaseOrderId, supplierId);
  // }

  // ==========================================
  // ORDER DELIVERY
  // ==========================================

  // @Version('1')
  // @Post(':purchaseOrderId/initiate-delivery')
  // @ApiOperation({
  //   summary: 'Initiate order delivery',
  //   description: 'Initiates delivery process by selecting items and generating OTP code',
  // })
  // @ApiBody({ type: DeliverOrderDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Delivery initiated successfully',
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       success: { type: 'boolean' },
  //       message: { type: 'string' },
  //       otpCode: { type: 'string', description: '6-digit OTP code (valid for 1 minute)' },
  //       expiresAt: { type: 'string', format: 'date-time' },
  //       itemsToDeliver: {
  //         type: 'array',
  //         items: {
  //           type: 'object',
  //           properties: {
  //             itemId: { type: 'string' },
  //             itemName: { type: 'string' },
  //             quantity: { type: 'number' },
  //             unitPrice: { type: 'number' },
  //           },
  //         },
  //       },
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Order not ready for delivery or invalid items',
  // })
  // async initiateDelivery(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Body() deliverOrderDto: DeliverOrderDto,
  //   @Req() req: AuthenticatedRequest,
  // ) {
  //   return this.purchaseOrderService.initiateDelivery(
  //     purchaseOrderId,
  //     deliverOrderDto,
  //     req.user._id,
  //   );
  // }

  // @Version('1')
  // @Post(':purchaseOrderId/complete-delivery')
  // @ApiOperation({
  //   summary: 'Complete order delivery',
  //   description: 'Verifies OTP code and completes the delivery process',
  // })
  // @ApiBody({ type: VerifyOtpDeliveryDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Delivery completed successfully',
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       success: { type: 'boolean' },
  //       message: { type: 'string' },
  //       deliveredDate: { type: 'string', format: 'date-time' },
  //       deliveredBy: { type: 'string' },
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Invalid OTP code or delivery not initiated',
  // })
  // async completeDelivery(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Body() verifyOtpDeliveryDto: VerifyOtpDeliveryDto,
  //   @Req() req: AuthenticatedRequest,
  // ) {
  //   return this.purchaseOrderService.completeDelivery(
  //     purchaseOrderId,
  //     verifyOtpDeliveryDto,
  //     req.user._id,
  //   );
  // }

  @Version('1')
  @Post(':purchaseOrderId/resend-delivery-otp')
  @ApiOperation({
    summary: 'Resend delivery OTP',
    description: 'Resends OTP code for delivery verification',
  })
  @ApiResponse({
    status: 200,
    description: 'OTP code resent successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        otpCode: { type: 'string', description: 'New 6-digit OTP code (valid for 1 minute)' },
        expiresAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Delivery not initiated',
  })
  async resendDeliveryOtp(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.resendDeliveryOtp(purchaseOrderId, req.user._id);
  }

  @Version('1')
  @Get(':purchaseOrderId/delivery-status')
  @ApiOperation({
    summary: 'Get delivery status',
    description: 'Gets current delivery status and information for a purchase order',
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        canDeliver: { type: 'boolean', description: 'Whether order can be delivered' },
        isDeliveryInitiated: {
          type: 'boolean',
          description: 'Whether delivery has been initiated',
        },
        otpExpiresAt: { type: 'string', format: 'date-time', description: 'OTP expiration time' },
        deliveredDate: {
          type: 'string',
          format: 'date-time',
          description: 'Delivery completion date',
        },
        deliveredBy: { type: 'string', description: 'User who delivered the order' },
        deliveryNotes: { type: 'string', description: 'Delivery notes' },
        status: { type: 'string', description: 'Current order status' },
        message: { type: 'string', description: 'Status message' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  async getDeliveryStatus(@Param('purchaseOrderId') purchaseOrderId: string) {
    return this.purchaseOrderService.getDeliveryStatus(purchaseOrderId);
  }

  @Version('1')
  @Get(':purchaseOrderId/available-items')
  @ApiOperation({
    summary: 'Get available items for delivery',
    description: 'Gets all items available for delivery from a purchase order',
  })
  @ApiResponse({
    status: 200,
    description: 'Available items retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              description: { type: 'string' },
              quantity: { type: 'number' },
              unitPrice: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
        totalItems: { type: 'number' },
        totalValue: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Order not ready for delivery',
  })
  async getAvailableItemsForDelivery(@Param('purchaseOrderId') purchaseOrderId: string) {
    return this.purchaseOrderService.getAvailableItemsForDelivery(purchaseOrderId);
  }

  // @Version('1')
  // @Post(':purchaseOrderId/delivery-observations')
  // @ApiOperation({
  //   summary: 'Update delivery observations and evidence',
  //   description: 'Updates delivery observations and uploads evidence files',
  // })
  // @ApiBody({ type: DeliveryObservationsDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Delivery observations updated successfully',
  //   schema: {
  //     type: 'object',
  //     properties: {
  //       success: { type: 'boolean' },
  //       message: { type: 'string' },
  //       deliveryObservations: { type: 'string' },
  //       evidenceUrls: { type: 'array', items: { type: 'string' } },
  //     },
  //   },
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Purchase order not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Delivery not initiated or invalid data',
  // })
  // async updateDeliveryObservations(
  //   @Param('purchaseOrderId') purchaseOrderId: string,
  //   @Body() deliveryObservationsDto: DeliveryObservationsDto,
  //   @Req() req: AuthenticatedRequest,
  // ) {
  //   return this.purchaseOrderService.updateDeliveryObservations(
  //     purchaseOrderId,
  //     deliveryObservationsDto,
  //     req.user._id,
  //   );
  // }

  @Version('1')
  @Post(':purchaseOrderId/select-delivery-items')
  @ApiOperation({
    summary: 'Select delivery items for a purchase order',
    description:
      'Allows the requester to select which items and quantities from the purchase order will be delivered. ' +
      'This does NOT affect the total order, only the delivery subset. After selection, the chosen items can be retrieved with getSelectedDeliveryItems.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          description: 'Array of items with the quantities selected for delivery',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              quantity: {
                type: 'number',
                description: 'Quantity selected for delivery (must be ≤ ordered quantity)',
              },
            },
            required: ['itemId', 'quantity'],
          },
        },
        deliveryNotes: {
          type: 'string',
          description: 'Optional notes for this delivery',
        },
      },
      required: ['items'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery items successfully selected',
    schema: {
      type: 'object',
      properties: {
        purchaseOrderId: { type: 'string' },
        deliveryInitiatedAt: { type: 'string', format: 'date-time' },
        deliveryInitiatedBy: { type: 'object' },
        selectedItems: {
          type: 'array',
          description: 'Items selected for this delivery only',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              quantity: { type: 'number' },
              unitPrice: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
        totalItems: { type: 'number' },
        totalValue: { type: 'number' },
      },
    },
    example: {
      purchaseOrderId: '507f1f77bcf86cd799439011',
      deliveryInitiatedAt: '2024-01-15T10:00:00.000Z',
      deliveryInitiatedBy: {
        fullName: 'Carlos López',
        email: 'carlos@example.com',
      },
      selectedItems: [
        {
          itemId: '507f1f77bcf86cd799439012',
          itemName: 'Monitor Dell 27"',
          quantity: 2,
          unitPrice: 800000,
          totalPrice: 1600000,
        },
      ],
      totalItems: 1,
      totalValue: 1600000,
    },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({
    status: 400,
    description: 'Invalid selection (e.g., item not in order, or quantity too high)',
  })
  async selectDeliveryItems(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() deliverOrderDto: DeliverOrderDto,
    @Req() req: any, // o puedes usar un decorador de usuario si ya tienes auth
  ) {
    return this.purchaseOrderService.selectDeliveryItems(purchaseOrderId, deliverOrderDto.items);
  }

  @Version('1')
  @Get(':purchaseOrderId/selected-delivery-items')
  @ApiOperation({
    summary: 'Get selected delivery items',
    description:
      'Gets ONLY the items and quantities selected by the requester for delivery (NOT the total order quantities). This shows what the receiver should expect to receive.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Selected delivery items retrieved successfully - Shows ONLY the quantities selected by requester, NOT total order quantities',
    schema: {
      type: 'object',
      properties: {
        purchaseOrderId: { type: 'string' },
        deliveryInitiatedAt: { type: 'string', format: 'date-time' },
        deliveryInitiatedBy: { type: 'string' },
        selectedItems: {
          type: 'array',
          description: 'Items with ONLY the quantities selected for delivery by the requester',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              quantity: {
                type: 'number',
                description: 'Quantity selected for delivery (NOT total ordered quantity)',
              },
              unitPrice: { type: 'number' },
              totalPrice: {
                type: 'number',
                description: 'Total price for selected quantity only',
              },
            },
          },
        },
        totalItems: {
          type: 'number',
          description: 'Total number of selected items (NOT total items in order)',
        },
        totalValue: {
          type: 'number',
          description: 'Total value of selected items only',
        },
      },
    },
    example: {
      purchaseOrderId: '507f1f77bcf86cd799439011',
      deliveryInitiatedAt: '2024-01-15T10:00:00.000Z',
      deliveryInitiatedBy: {
        fullName: 'María García',
        email: 'maria@example.com',
      },
      selectedItems: [
        {
          itemId: '507f1f77bcf86cd799439012',
          itemName: 'Apple Macbook Pro M1 2025',
          quantity: 1, // ← Only 1 selected for delivery (even if 5 were ordered)
          unitPrice: 2500000,
          totalPrice: 2500000,
        },
      ],
      totalItems: 1, // ← Only selected items count
      totalValue: 2500000, // ← Only selected items value
    },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Delivery not initiated' })
  async getSelectedDeliveryItems(@Param('purchaseOrderId') purchaseOrderId: string) {
    return this.purchaseOrderService.getSelectedDeliveryItems(purchaseOrderId);
  }

  @Version('1')
  @Get(':purchaseOrderId/delivery-comparison')
  @ApiOperation({
    summary: 'Compare total order items vs selected delivery items',
    description:
      'Shows the difference between total order quantities and selected delivery quantities for comparison',
  })
  @ApiResponse({
    status: 200,
    description: 'Comparison between total order items and selected delivery items',
    schema: {
      type: 'object',
      properties: {
        purchaseOrderId: { type: 'string' },
        totalOrderItems: {
          type: 'array',
          description: 'All items from the original purchase order with total quantities',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              totalOrderedQuantity: { type: 'number' },
              unitPrice: { type: 'number' },
              totalOrderedValue: { type: 'number' },
            },
          },
        },
        selectedDeliveryItems: {
          type: 'array',
          description: 'Only the items selected for delivery with selected quantities',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              selectedQuantity: { type: 'number' },
              unitPrice: { type: 'number' },
              selectedValue: { type: 'number' },
            },
          },
        },
        summary: {
          type: 'object',
          properties: {
            totalOrderedItems: { type: 'number' },
            totalOrderedValue: { type: 'number' },
            selectedItems: { type: 'number' },
            selectedValue: { type: 'number' },
            differenceItems: { type: 'number' },
            differenceValue: { type: 'number' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Delivery not initiated' })
  async getDeliveryComparison(@Param('purchaseOrderId') purchaseOrderId: string) {
    return this.purchaseOrderService.getDeliveryComparison(purchaseOrderId);
  }

  @Version('1')
  @Post(':purchaseOrderId/confirm-delivery-reception')
  @ApiOperation({
    summary: 'Confirm delivery reception',
    description:
      'Confirms the reception of delivery items, adds observations and evidence, generates OTP for delivery person',
  })
  @ApiBody({ type: ConfirmDeliveryReceptionDto })
  @ApiResponse({
    status: 200,
    description: 'Delivery reception confirmed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        otpCode: { type: 'string', description: 'OTP code for delivery person' },
        expiresAt: { type: 'string', format: 'date-time' },
        confirmedAt: { type: 'string', format: 'date-time' },
        confirmedBy: { type: 'string' },
        observations: { type: 'string' },
        evidenceCount: { type: 'number' },
        itemsReceived: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              itemId: { type: 'string' },
              itemName: { type: 'string' },
              quantity: { type: 'number' },
              unitPrice: { type: 'number' },
              totalPrice: { type: 'number' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Delivery not initiated or items do not match' })
  async confirmDeliveryReception(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() confirmDeliveryReceptionDto: ConfirmDeliveryReceptionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.confirmDeliveryReception(
      purchaseOrderId,
      confirmDeliveryReceptionDto,
      req.user._id,
    );
  }

  @Version('1')
  @Post(':purchaseOrderId/complete-delivery-with-otp')
  @ApiOperation({
    summary: 'Complete delivery with OTP',
    description: 'Completes the delivery process using the OTP provided by the receiver',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        otpCode: {
          type: 'string',
          description: 'OTP code provided by the receiver',
          example: '123456',
        },
      },
      required: ['otpCode'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery completed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        completedAt: { type: 'string', format: 'date-time' },
        completedBy: { type: 'string' },
        deliveryStatus: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Invalid OTP or delivery not confirmed' })
  async completeDeliveryWithOtp(
    @Param('purchaseOrderId') purchaseOrderId: string,
    @Body() body: { otpCode: string },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.purchaseOrderService.completeDeliveryWithOtp(
      purchaseOrderId,
      body.otpCode,
      req.user._id,
    );
  }
}
