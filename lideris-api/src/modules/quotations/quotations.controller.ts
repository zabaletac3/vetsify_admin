import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Delete,
  Version,
  Query,
  UsePipes,
  Req,
  Body,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { Quotation } from '@shared/schemas/quotation.schema';
import { Request } from 'express';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import {
  ApproveQuotationDto,
  CreateQuotationDto,
  QueryQuotationDto,
  HandleRequestReviewDto,
  UpdateQuotationDto,
} from '@shared/dtos/quotes/quotations.dto';
import { Authorized } from '@shared/decorators/authorized.decorator';
import { UseGuards } from '@nestjs/common';
import { AuthorizedGuard } from '@shared/guards/authorized.guard';

import { QuotationsService } from './quotations.service';
import {
  approveQuotationSchema,
  createQuotationSchema,
  requestReviewSchema,
  updateQuotationSchema,
} from './joiValidation';
import { ApproveQuotationService } from './services/approve-quotation.service';
import { CreateQuotationService } from './services/create-quotation.service';
import { FindAllQuotationsService } from './services/find-all-quotations.service';
import { HandleRequestReviewService } from './services/handle-request-review.service';

@ApiTags('quotations')
@Controller('quotations')
@ApiResponse({
  status: 401,
  description: 'Unauthorized - Invalid token or missing authentication',
})
@ApiResponse({
  status: 403,
  description: 'Forbidden - User does not have required permissions',
})
export class QuotationsController {
  constructor(
    private readonly quotationsService: QuotationsService,
    private readonly approveQuotationService: ApproveQuotationService,
    private readonly createQuotationService: CreateQuotationService,
    private readonly findAllQuotationsService: FindAllQuotationsService,
    private readonly requestReviewService: HandleRequestReviewService,
  ) {}

  @Version('1')
  @Post()
  @ApiOperation({
    summary: 'Create quotation',
    description: 'Creates a new quotation linked to a purchase order',
  })
  @ApiResponse({
    status: 201,
    description: 'Quotation created successfully',
    type: Quotation,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Purchase order not found',
  })
  @UsePipes(new JoiValidationPipe(createQuotationSchema))
  async createQuotation(@Body() createQuotationDto: CreateQuotationDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return await this.createQuotationService.execute(createQuotationDto, user?.id);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Handle quotation review request',
    description: `Manages the review request workflow for approved quotations. This endpoint supports two actions:
    
**REQUESTED_REVIEW**: Requests a review for an approved quotation. The quotation must be in 'approved' status. Requires a justification explaining why the review is needed.

**REQUEST_REVIEW_DONE**: Marks the review as complete and returns the quotation to 'approved' status. The quotation must be in 'requested_review' status. Justification is not allowed for this action.`,
  })
  @ApiResponse({
    status: 200,
    description:
      'Review request handled successfully. Returns the updated quotation with _id and status.',
    schema: {
      type: 'object',
      properties: {
        _id: { type: 'string', example: '507f1f77bcf86cd799439011' },
        status: {
          type: 'string',
          enum: ['requested_review', 'approved'],
          example: 'requested_review',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: `Bad Request. Possible error codes:
- **QUOTATION_NOT_APPROVED**: Cannot request review because quotation is not in 'approved' status
- **QUOTATION_NOT_REQUEST_REVIEW**: Cannot complete review because quotation is not in 'requested_review' status
- **Validation errors**: Invalid quotation ID format or missing required fields`,
  })
  @ApiResponse({
    status: 404,
    description: 'QUOTATION_NOT_FOUND - The specified quotation does not exist',
  })
  @ApiBody({
    type: HandleRequestReviewDto,
    description: 'Request review action payload',
    examples: {
      requestReview: {
        summary: 'Request a review',
        description: 'Request a review for an approved quotation with justification',
        value: {
          quotationId: '507f1f77bcf86cd799439011',
          action: 'requested_review',
          justificationForRequestReview: 'Need manager approval before proceeding with this vendor',
        },
      },
      completeReview: {
        summary: 'Complete review',
        description: 'Mark the review as complete and return quotation to approved status',
        value: {
          quotationId: '507f1f77bcf86cd799439011',
          action: 'request_review_done',
        },
      },
    },
  })
  @Post('request-review')
  @UsePipes(new JoiValidationPipe(requestReviewSchema))
  async requestReview(@Body() dto: HandleRequestReviewDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return await this.requestReviewService.execute(dto, user?.id);
  }

  @Version('1')
  @Get()
  @ApiOperation({
    summary: 'Get all quotations',
    description: 'Retrieves a paginated list of quotations with optional filters',
  })
  @ApiResponse({
    status: 204,
    description: 'No quotations found',
  })
  @ApiPaginatedResponse(Quotation)
  async getAllQuotes(@Query() queryQuotationDto: QueryQuotationDto) {
    return this.findAllQuotationsService.execute(queryQuotationDto);
  }

  @Version('1')
  @Get(':id')
  @ApiOperation({
    summary: 'Get quotation by ID',
    description: 'Retrieves a specific quotation by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Quotation found',
    type: Quotation,
  })
  @ApiResponse({
    status: 404,
    description: 'Quotation not found',
  })
  async getQuoteById(@Param('id') id: string) {
    return this.quotationsService.getQuotationById(id);
  }

  @Version('1')
  @Patch(':id')
  @ApiOperation({
    summary: 'Update quotation',
    description: 'Updates an existing quotation by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Quotation updated successfully',
    type: Quotation,
  })
  @ApiResponse({
    status: 404,
    description: 'Quotation not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(updateQuotationSchema))
  async updateQuote(
    @Param('id') id: string,
    @Body() updateQuotationDto: UpdateQuotationDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.quotationsService.updateQuotation(id, updateQuotationDto, user?.id);
  }

  @Version('1')
  @Patch(':id/approve')
  @ApiOperation({
    summary: 'Approve quotation',
    description: 'Approves a quotation by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Quotation approved successfully',
    type: Quotation,
  })
  @ApiResponse({
    status: 404,
    description: 'Quotation not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data',
  })
  @UsePipes(new JoiValidationPipe(approveQuotationSchema))
  @UseGuards(AuthorizedGuard)
  @Authorized()
  async approveQuote(
    @Param('id') id: string,
    @Body() approveQuotationDto: ApproveQuotationDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.approveQuotationService.approveQuotation(id, approveQuotationDto, user?.id);
  }

  @Version('1')
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete quotation',
    description: 'Deletes a quotation by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Quotation deleted successfully',
    type: Quotation,
  })
  @ApiResponse({
    status: 404,
    description: 'Quotation not found',
  })
  async deleteQuote(@Param('id') id: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.quotationsService.deleteQuote(id, user?.id);
  }
}
