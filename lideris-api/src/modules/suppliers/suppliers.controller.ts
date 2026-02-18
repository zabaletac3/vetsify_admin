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
  applyDecorators,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiParam,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
  ApiBadGatewayResponse,
  ApiCreatedResponse,
  ApiResponse,
} from '@nestjs/swagger';
import { CreateSupplierDto } from '@shared/dtos/suppliers/create-supplier-dto';
import { UpdateSuppliersDto } from '@shared/dtos/suppliers/update-supplier.dto';
import { Supplier } from '@shared/schemas/supplier/supplier.schema';
import { Roles } from '@shared/decorators/role.decorator';
import { Permissions } from '@shared/decorators/permission.decorator';
import { PermissionAction } from '@shared/enum/permission.enum';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationSupplierDto from '@shared/dtos/suppliers/pagination-supplier-dto';
import { SupplierStatus } from '@shared/enum/supplier.enum';
import { DeleteAuditLogDto } from '@shared/dtos/suppliers/delete-audit-log-supplier-dto';
import { DeleteSupplierDocumentDto } from '@shared/dtos/suppliers/delete-document-dto';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';
import { UpdateAuditLogDto } from '@shared/dtos/suppliers/update-audit-log-supplier-dto';
import { CreateAuditLogDto } from '@shared/dtos/suppliers/create-audit-log-dto';
import { CreateSupplierDocumentDto } from '@shared/dtos/suppliers/create-document-supplier-dto';
import { UpdateSupplierDocumentDto } from '@shared/dtos/suppliers/update-document-supplier-dto';
import ChangeSupplierCategoryDto from '@shared/dtos/suppliers/change-supplier-category.dto';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';
import PaginationDto from '@shared/dtos/pagination.dto';
import { AbacFilter } from '@shared/decorators/abac-filter.decorator';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import { SupplierByNitResponseDto } from '@shared/dtos/suppliers/supplier-by-nit-response.dto';
import { SupplierByRutResponseDto } from '@shared/dtos/suppliers/supplier-by-rut-response.dto';
import { SupplierGetInformationByRutDto } from '@shared/dtos/suppliers/supplier-get-information-by-rut.dto';
import { AddOrRemoveQuery } from '@shared/enum/queries.enum';
import { BankAccountType } from '@shared/enum/supplier.enum';

import { SuppliersService } from './suppliers.service';
import {
  auditLogsValidationSchema,
  documentsValidationSchema,
  createSupplierSchema,
  updateSupplierSchema,
  findSupplierSchema,
  changeSupplierCategoryDtoSchema,
  deleteAuditLogSchema,
} from './joiValidation';

@ApiTags('suppliers')
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  // CREATE
  @Post()
  @Version('1')
  @ApiOperation({ summary: 'Create a new supplier' })
  @ApiBody({ type: CreateSupplierDto })
  @ApiCreatedResponse({ description: 'Supplier successfully created', type: Supplier })
  @UsePipes(new JoiValidationPipe(createSupplierSchema))
  async createSupplier(@Body() dto: CreateSupplierDto) {
    return this.suppliersService.createSupplier(dto);
  }

  @Post('/create-audit-log/:id')
  @Version('1')
  @ApiOperation({ summary: 'Create audit log for supplier' })
  @ApiCreatedResponse({ type: CreateAuditLogDto })
  @ApiBadGatewayResponse({ description: 'Audit log creation failed' })
  @UsePipes(new JoiValidationPipe(auditLogsValidationSchema))
  async createAuditLog(@Param('id') id: string, @Body() dto: CreateAuditLogDto) {
    return this.suppliersService.createAuditLog(id, dto);
  }

  @Post('/create-document/:id')
  @Version('1')
  @ApiOperation({ summary: 'Create supplier document' })
  @ApiCreatedResponse({ type: CreateSupplierDocumentDto })
  @ApiBadGatewayResponse({ description: 'Document creation failed' })
  @UsePipes(new JoiValidationPipe(documentsValidationSchema))
  async createDocument(@Param('id') id: string, @Body() dto: CreateSupplierDocumentDto) {
    return this.suppliersService.createDocument(id, dto);
  }

  @Post('information-by-rut')
  @Version('1')
  @ApiOperation({ summary: 'Get information by rut' })
  @ApiOkResponse({ type: SupplierByRutResponseDto })
  async getInformationByRut(@Body() dto: SupplierGetInformationByRutDto) {
    return this.suppliersService.getInformationSupplierByRut(dto.rutUrl);
  }

  // READ
  @Get('all/:companyId')
  @Version('1')
  @ApiOperation({ summary: 'Get all suppliers' })
  @ApiOkResponse({ type: [Supplier] })
  @Permissions('suppliers', PermissionAction.GET)
  @UsePipes(new JoiValidationPipe(findSupplierSchema))
  async getAllSuppliers(
    @Query() query: PaginationSupplierDto,
    @Param('companyId') companyId: string,
  ) {
    return this.suppliersService.findAllSuppliers(companyId, query);
  }

  @Get('information-by-nit/:nit')
  @Version('1')
  @ApiOperation({ summary: 'Get information by nit' })
  @ApiParam({ name: 'nit' })
  @ApiOkResponse({ type: SupplierByNitResponseDto })
  async getInformationByNit(@Param('nit') nit: string) {
    return this.suppliersService.extracInformationByNit(nit);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({ summary: 'Get supplier by ID' })
  @ApiOkResponse({ type: Supplier })
  @ApiParam({ name: 'id' })
  @Permissions('suppliers', PermissionAction.GET)
  async getSupplierById(@Param('id') id: string) {
    return this.suppliersService.findSupplierById(id);
  }

  @Get(':supplierId/purchase-orders')
  @Version('1')
  @ApiOperation({ summary: 'Get purchase orders by supplier' })
  @ApiOkResponse({ description: 'List of purchase orders' })
  @Permissions('purchase-orders', PermissionAction.GET)
  async getPurchaseOrdersBySupplier(
    @Param('supplierId') supplierId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.suppliersService.purchaseOrderBySupplier(supplierId, pagination);
  }

  @Patch('active')
  @Version('2')
  @ApiOperation({ summary: 'Get all active suppliers' })
  @ApiOkResponse({ type: [Supplier] })
  async getActiveSuppliers(@AbacFilter() abacFilter: AbacFilterInterface) {
    console.log('abacFilter', abacFilter);

    return this.suppliersService.findAllSuppliersActive();
  }

  // UPDATE
  @Version('1')
  @Patch(':id')
  @CustomApiUpdateSupplierDocs()
  @Permissions('suppliers', PermissionAction.UPDATE)
  @UsePipes(new JoiValidationPipe(updateSupplierSchema))
  async updateSupplier(@Param('id') id: string, @Body() dto: UpdateSuppliersDto) {
    return this.suppliersService.update(id, dto);
  }
  // ... rest of methods

  @Patch(':supplierId/delete-audit-log')
  @Version('1')
  @ApiOperation({ summary: 'Delete audit log' })
  @ApiOkResponse({ type: DeleteAuditLogDto })
  @ApiUnauthorizedResponse({ description: 'Token invalid' })
  @ApiNotFoundResponse({ description: 'Suppliers not found' })
  @UsePipes(new JoiValidationPipe(deleteAuditLogSchema))
  async deleteAuditLog(
    @Param('supplierId') supplierId: string,
    @Body() dto: DeleteAuditLogDto,
    @Req() req: Request,
  ) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.suppliersService.deleteAuditLog(supplierId, dto, user);
  }

  @Patch('/update-audit-log')
  @Version('1')
  @ApiOperation({ summary: 'Update audit log' })
  @ApiOkResponse({ type: UpdateAuditLogDto })
  @ApiUnauthorizedResponse({ description: 'Token invalid' })
  @ApiNotFoundResponse({ description: 'Suppliers not found' })
  async updateAuditLog(@Body() dto: UpdateAuditLogDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.suppliersService.updateAuditLog(dto, user);
  }

  @Patch(':id/assign-category')
  @Version('1')
  @UsePipes(new JoiValidationPipe(changeSupplierCategoryDtoSchema))
  @ApiOperation({ summary: 'Assign a category to a supplier' })
  @ApiResponse({ status: 200, description: 'Category assigned correctly', type: Supplier })
  @ApiResponse({ status: 404, description: 'Supplier not found' })
  @ApiResponse({ status: 400, description: 'Validation error or category already assigned' })
  async assignCategoryToSupplier(
    @Param('id') id: string,
    @Body() changeSupplierCategoryDto: ChangeSupplierCategoryDto,
  ): Promise<Supplier> {
    return this.suppliersService.assignCategoryToSupplier(id, changeSupplierCategoryDto);
  }

  @Patch('/update-document')
  @Version('1')
  @ApiOperation({ summary: 'Update document' })
  @ApiOkResponse({ type: UpdateSupplierDocumentDto })
  @ApiUnauthorizedResponse({ description: 'Token invalid' })
  @ApiNotFoundResponse({ description: 'Suppliers not found' })
  async updateDocument(@Body() dto: UpdateSupplierDocumentDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.suppliersService.updateDocument(dto, user);
  }

  @Patch(':id/approve')
  @Version('1')
  @ApiOperation({ summary: 'Approve or reject a supplier' })
  @ApiOkResponse({ type: Supplier })
  @Roles('authorized')
  @Permissions('suppliers', PermissionAction.UPDATE)
  async approveSupplier(
    @Param('id') id: string,
    @Query() query: { state: SupplierStatus },
    @Req() req: AuthenticatedRequest,
  ) {
    return this.suppliersService.setSupplierApproval(id, query.state, req);
  }

  // DELETE

  @Delete('/delete-document')
  @Version('1')
  @ApiOperation({ summary: 'Delete document from supplier' })
  @ApiOkResponse({ type: DeleteSupplierDocumentDto })
  @ApiUnauthorizedResponse({ description: 'Token invalid' })
  @ApiNotFoundResponse({ description: 'Suppliers not found' })
  async deleteDocument(@Body() dto: DeleteSupplierDocumentDto, @Req() req: Request) {
    const token = extractTokenFromHeader(req);
    const user = decodeJWTToken(token);

    return this.suppliersService.deleteDocument(dto, user);
  }

  @Delete(':id')
  @Version('1')
  @ApiOperation({ summary: 'Delete supplier' })
  @ApiParam({ name: 'id' })
  @ApiOkResponse({ type: Supplier })
  @Permissions('suppliers', PermissionAction.DELETE)
  async deleteSupplier(@Param('id') id: string) {
    return this.suppliersService.deleteSupplier(id);
  }
}

function CustomApiUpdateSupplierDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Update supplier information',
      description: `
Updates detailed information about a supplier. 
This endpoint supports **granular updates** for complex fields like \`contactInformation\` and \`bankInformation\`, allowing you to Add, Remove, or Update specific items without replacing the entire array.

### Update Capabilities:
- **Basic Info**: Update simple fields like name, address, phone, etc.
- **Contact Information**:
  - **ADD**: Append new contacts to the list.
  - **REMOVE**: Remove contacts by email.
  - **UPDATE**: Modify details of an existing contact (lookup by oldEmail).
- **Bank Information**:
  - **ADD**: Append new bank accounts.
  - **REMOVE**: Remove bank accounts by bankNumber.
  - **UPDATE**: Modify details of an existing bank account (lookup by oldBankNumber).
      `,
    }),
    ApiBody({
      type: UpdateSuppliersDto,
      examples: {
        'Update Basic Info': {
          summary: 'Update Basic Info',
          description: 'Update simple fields like address and city.',
          // value: UpdateSuppliersDto,
        },
        'Add Contact Info': {
          summary: 'Add Contact Information',
          description: 'Add a new contact to the supplier.',
          value: {
            addOrRemoveContactInformation: {
              action: AddOrRemoveQuery.ADD,
              contactInformation: [
                {
                  name: 'New Contact',
                  email: 'new.contact@example.com',
                  phone: '3001234567',
                  isPrimary: false,
                  area: 'Sales',
                },
              ],
            },
          },
        },
        'Remove Contact Info': {
          summary: 'Remove Contact Information',
          description: 'Remove an existing contact by email.',
          value: {
            addOrRemoveContactInformation: {
              action: AddOrRemoveQuery.REMOVE,
              contactInformation: [
                {
                  email: 'old.contact@example.com',
                  // Other fields are ignored during removal, only email is required
                  name: '',
                  phone: '',
                  isPrimary: false,
                },
              ],
            },
          },
        },
        'Update Contact Info': {
          summary: 'Update Specific Contact',
          description: 'Update details of a specific contact identified by oldEmail.',
          value: {
            updateContactInformation: {
              oldEmail: 'current.email@example.com',
              newContactInformation: {
                email: 'updated.email@example.com', // Optional: can change email too
                phone: '3119876543',
                area: 'Management',
                isPrimary: true,
              },
            },
          },
        },
        'Add Bank Info': {
          summary: 'Add Bank Information',
          description: 'Add a new bank account.',
          value: {
            addOrRemoveBankInformation: {
              action: AddOrRemoveQuery.ADD,
              bankInformation: [
                {
                  bankAccount: 'Bancolombia',
                  bankAccountType: BankAccountType.SAVINGS,
                  bankNumber: '9876543210',
                  certificateBank: 'https://url-to-certificate.com',
                },
              ],
            },
          },
        },
        'Remove Bank Info': {
          summary: 'Remove Bank Information',
          description: 'Remove a bank account by bankNumber.',
          value: {
            addOrRemoveBankInformation: {
              action: AddOrRemoveQuery.REMOVE,
              bankInformation: [
                {
                  bankNumber: '9876543210',
                  // Other fields ignored
                  bankAccount: '',
                  bankAccountType: BankAccountType.SAVINGS,
                },
              ],
            },
          },
        },
        'Update Bank Info': {
          summary: 'Update Specific Bank Account',
          description: 'Update details of a specific bank account identified by oldBankNumber.',
          value: {
            updateBankInformation: {
              oldBankNumber: '9876543210',
              newBankInformation: {
                bankNumber: '1122334455', // Optional: can change account number
                bankAccount: 'Davivienda',
                bankAccountType: BankAccountType.CHECKING,
                certificateBank: 'https://new-url.com',
              },
            },
          },
        },
      },
    }),
    ApiOkResponse({
      type: Supplier,
      description: 'Supplier updated successfully.',
    }),
    ApiBadGatewayResponse({
      description: `Bad Request. Common validation errors:
      
### 1. Contact Information Errors
| Error Key | Description |
|-----------|-------------|
| \`EMAIL_NOT_FOUND\` | Tried to remove/update an email that does not exist in the supplier. |
| \`EMAIL_ALREADY_EXISTS_IN_ANOTHER_SUPPLIER\` | The new email is already taken by another supplier. |
| \`EMAIL_ALREADY_EXISTS_IN_THIS_SUPPLIER\` | The new email causes a duplicate within the same supplier's contact list. |
| \`CONTACT_INFORMATION_NOT_FOUND\` | The contact to update was not found. |

### 2. Bank Information Errors
| Error Key | Description |
|-----------|-------------|
| \`BANK_ACCOUNT_NOT_FOUND\` | Tried to remove a bank account that does not exist. |
| \`BANK_INFORMATION_NOT_FOUND\` | The bank account to update was not found. |
| \`BANK_ACCOUNT_EXISTS_IN_OTHER_SUPPLIER\` | The new bank number is already registered for another supplier. |
| \`BANK_ACCOUNT_EXISTS_IN_THIS_SUPPLIER\` | The new bank number causes a duplicate within the same supplier. |

### 3. General Errors
| Error Key | Description |
|-----------|-------------|
| \`NO_DATA_TO_UPDATE\` | The request payload for an update action was empty. |
| \`SUPPLIER_NOT_FOUND\` | The supplier ID provided does not exist. |
      `,
    }),
  );
}
