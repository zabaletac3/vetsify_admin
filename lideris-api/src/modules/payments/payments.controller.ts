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
} from '@nestjs/common';
import { ApiBody, ApiTags, ApiResponse, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Payment } from '@shared/schemas/payment.schema';
import { CreatePaymentDto } from '@shared/dtos/payments/create-payment.dto';
import PaginationPaymentDto from '@shared/dtos/payments/pagination-payment.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { PaymentsService } from './payments.service';
import { createPaymentSchema, updatePaymentSchema } from './joiValidation';

@ApiTags('payments')
@Controller('payments')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class PaymentsController {
  // constructor(private readonly paymentsService: PaymentsService) {}
  // @Version('1')
  // @Post()
  // @ApiOperation({
  //   summary: 'Create payment',
  //   description: 'Creates a new payment record in the system',
  // })
  // @ApiBody({ type: CreatePaymentDto })
  // @ApiResponse({
  //   status: 201,
  //   description: 'Payment created successfully',
  //   type: Payment,
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Bad Request - Invalid input data',
  // })
  // @UsePipes(new JoiValidationPipe(createPaymentSchema))
  // async create(@Body() createPaymentDto: CreatePaymentDto) {
  //   return this.paymentsService.create(createPaymentDto);
  // }
  // @Version('1')
  // @Get()
  // @ApiOperation({
  //   summary: 'Get all payments',
  //   description: 'Retrieves a paginated list of payments with optional filters',
  // })
  // @ApiQuery({
  //   name: 'paginationDto',
  //   type: PaginationPaymentDto,
  //   required: true,
  // })
  // @ApiPaginatedResponse(Payment)
  // async findAll(@Query() paginationDto: PaginationPaymentDto) {
  //   return this.paymentsService.findAll(paginationDto);
  // }
  // @Version('1')
  // @Get(':id')
  // @ApiOperation({
  //   summary: 'Get payment by ID',
  //   description: 'Retrieves a specific payment by its ID',
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Payment found',
  //   type: Payment,
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Payment not found',
  // })
  // async findOne(@Param('id') id: string) {
  //   return this.paymentsService.findOne(id);
  // }
  // @Version('1')
  // @Patch(':id')
  // @ApiOperation({
  //   summary: 'Update payment',
  //   description: 'Updates an existing payment by its ID',
  // })
  // @ApiBody({ type: CreatePaymentDto })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Payment updated successfully',
  //   type: Payment,
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Payment not found',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Bad Request - Invalid input data',
  // })
  // @UsePipes(new JoiValidationPipe(updatePaymentSchema))
  // async update(@Param('id') id: string, @Body() updatePaymentDto: CreatePaymentDto) {
  //   return this.paymentsService.update(id, updatePaymentDto);
  // }
  // @Version('1')
  // @Delete(':id')
  // @ApiOperation({
  //   summary: 'Delete payment',
  //   description: 'Soft deletes a payment by its ID',
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Payment deleted successfully',
  //   type: Payment,
  // })
  // @ApiResponse({
  //   status: 404,
  //   description: 'Payment not found',
  // })
  // async delete(@Param('id') id: string) {
  //   return this.paymentsService.remove(id);
  // }
}
