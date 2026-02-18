import { Body, Controller, Get, Param, Post, Req, UsePipes, Version, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Types } from 'mongoose';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { ParamJoiValidationPipe } from '@shared/pipes/param-joi-validation.pipe';
import { AbacFilter } from '@shared/decorators';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { ParentScope } from '@shared/enum/position.enum';

import { CreatePurchasePaymentService } from './services/create-purchase-payment.service';
// import { HandlePaymentDto, PaymentAction } from './dto/handle-payment.dto';
import { FindByIdService } from './services/find-by-id.service';
import { FindAndFilterPaymentsService } from './services/find-and-filter-payments.service';
import { PaymentsFilterDto } from './dto/payments-filter.dto';
import { ApiGetAllPayments } from './docs/get-all-payments.docs';
import { ApiGetPaymentById } from './docs/get-payment.docs';
import { HandlerPaymentsService } from './services/handler-payments.service';
import { HandlerPaymentDto } from './dto/handler-payment.dto';
import { PaymentAction } from './enums/payment-action.enum';
import { ApiHandlerPayments } from './docs/handler-payment.docs';
import { companyIdParamSchema, handlerPaymentSchema, paymentsFilterSchema } from './joi-validation';
import { SyncPaymentsService } from './services/sync-payments.service';
import { ApiSyncPaymentsWithDocument } from './docs/sync-payments.docs';
import { SyncPaymentsDto } from './dto/sync-payments.dto';
import { FindPaymentByIdDto } from './dto/payment-by-id.dto';

@ApiTags('payments')
@Controller('payments')
export class PaymentController {
  constructor(
    private readonly createPurchasePaymentService: CreatePurchasePaymentService,
    private readonly handlerPaymentsService: HandlerPaymentsService,
    private readonly findByIdService: FindByIdService,
    private readonly findAndFilterPaymentsService: FindAndFilterPaymentsService,
    private readonly syncPaymentsService: SyncPaymentsService,
  ) {}

  @Version('1')
  @Get('company/:companyId')
  @ApiGetAllPayments()
  @UsePipes(new JoiValidationPipe(paymentsFilterSchema))
  async findPayments(
    @Param(new ParamJoiValidationPipe(companyIdParamSchema)) params: { companyId: string },
    @AbacFilter() abacFilter: { filter: AbacFilterInterface; scope: ParentScope | 'company' },
    @Query() filterDto: PaymentsFilterDto,
  ) {
    return this.findAndFilterPaymentsService.execute(params.companyId, abacFilter, filterDto);
  }

  @Version('1')
  @Post('handle')
  @ApiHandlerPayments()
  @UsePipes(new JoiValidationPipe(handlerPaymentSchema))
  async handlePayment(@Body() dto: HandlerPaymentDto, @Req() req: AuthenticatedRequest) {
    const userId = req.user._id.toString();

    return this.handlerPaymentsService.execute(dto, userId);
  }

  @Version('1')
  @Get(':id')
  @ApiGetPaymentById()
  async findPaymentById(@Param('id') id: string, @Query() dto: FindPaymentByIdDto) {
    return this.findByIdService.execute(id, dto);
  }
}
