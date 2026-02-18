import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UsePipes,
  Version,
} from '@nestjs/common';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { User } from '@shared/schemas/user.schema';
import { AbacFilter } from '@shared/decorators';
import { CreateEmployeeDto } from '@shared/dtos/users/create-employee.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { SearchDto } from '@shared/dtos/search.dto';
import { FilterUsersDto } from '@shared/dtos/users/filter-users.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { UpdateEmployeeDto } from '@shared/dtos/users/update-employee.dto';
import { SubPaginationEmployeeDto } from '@shared/dtos/users/sub-pagination-employee.dto';
import { HandleEmployeeStatusDto } from '@shared/dtos/users/handle-employee-status';
import AuthenticatedRequest from '@shared/interfaces/authenticated-request.interface';

import { EmployeesService } from './employees.service';
import {
  createEmployeeSchema,
  handleEmployeeStatusSchema,
  updateEmployeeSchema,
} from './joi-validation';

@ApiTags('human-resources')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Version('1')
  @ApiOperation({
    summary: 'Get all employees',
    description:
      'Retrieves a paginated list of employees with filtering capabilities:\n' +
      '- Supports search by: name, lastName, email, userName, phone, documentNumber, serial\n' +
      '- Applies ABAC filters automatically based on user permissions\n' +
      '- Filters employees by selected company\n' +
      '- Supports additional filters: isActive, departmentId, areaId, position, gender, maritalStatus\n' +
      '- Returns employees with populated company, department, area, position, and documents',
  })
  @ApiResponse({
    status: 200,
    description:
      '✅ Successfully retrieved employees list with pagination metadata:\n' +
      '- data: Array of employee objects\n' +
      '- total: Total number of employees matching filters\n' +
      '- page: Current page number\n' +
      '- limit: Items per page\n' +
      '- totalPages: Total number of pages',
  })
  @ApiResponse({
    status: 400,
    description: '❌ Bad Request – Invalid query parameters or filter values',
  })
  @ApiPaginatedResponse(User)
  @Get()
  async findAll(
    @Query() searchAndPaginationDto: SearchDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
    @Query() filterUsersDto: FilterUsersDto,
  ) {
    return this.employeesService.findAll(searchAndPaginationDto, abacFilters, filterUsersDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Get employee by ID',
    description:
      'Retrieves detailed information of a specific employee:\n' +
      '- Returns employee with all populated relationships\n' +
      '- Includes paginated history, documents, and status history\n' +
      '- Validates employee belongs to the specified company\n' +
      '- Supports sub-pagination for: history, documents, statusHistory',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Employee found successfully with:\n' +
      '- Full employee details\n' +
      '- Paginated history (default 10 items)\n' +
      '- Paginated documents (default 10 items)\n' +
      '- Paginated status history (default 10 items)\n' +
      '- Total counts and page counts for each sub-collection',
    type: User,
  })
  @ApiResponse({
    status: 400,
    description: '❌ Bad Request – Invalid ObjectId format or query parameters',
  })
  @ApiResponse({
    status: 404,
    description: '❌ Not Found – Employee with given ID not found in specified company',
  })
  @Get(':companyId/:id')
  async findEmployeeById(
    @Param('companyId') companyId: string,
    @Param('id') id: string,
    @Query() subPaginationDto: SubPaginationEmployeeDto,
  ) {
    return this.employeesService.findEmployeeById(companyId, id, subPaginationDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Create employee',
    description:
      'Creates a new employee with the following process:\n' +
      '- Validates all related entities (company, department, area, documents)\n' +
      '- Generates automatic username: name.lastname\n' +
      '- Generates default password: firstLetterName.firstLetterLastname.documentNumber\n' +
      '- Validates email uniqueness\n' +
      '- Validates department and area belong to specified company\n' +
      '- Sends welcome email with credentials\n' +
      '- Registers creation in history',
  })
  @ApiOkResponse({
    status: 201,
    description:
      '✅ Employee created successfully:\n' +
      '- Returns created employee object\n' +
      '- Welcome email sent with credentials\n' +
      '- Creation event registered in history',
    type: User,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '- Invalid data format or missing required fields\n' +
      '- Department does not belong to specified company\n' +
      '- Area does not belong to specified company\n' +
      '- One or more documents not found',
  })
  @ApiResponse({
    status: 404,
    description:
      '❌ Not Found – Possible causes:\n' +
      '- Company not found\n' +
      '- Department not found\n' +
      '- Area not found\n' +
      '- Position not found\n' +
      '- Document(s) not found',
  })
  @ApiResponse({
    status: 409,
    description: '❌ Conflict – Email already exists in the system',
  })
  @UsePipes(new JoiValidationPipe(createEmployeeSchema))
  @Post()
  async createEmployee(@Body() createEmployeeDto: CreateEmployeeDto) {
    return await this.employeesService.createEmployee(createEmployeeDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Update employee',
    description:
      'Updates employee information with support for complex operations:\n\n' +
      '**Simple field updates:**\n' +
      '- Personal information: name, lastName, documentType, documentNumber, birthDate, gender, maritalStatus\n' +
      '- Contact: email, phone, secondaryPhone, address, city, country, region\n' +
      '- Employment: hiringDate\n\n' +
      '**Complex operations:**\n' +
      '- `addOrRemoveDocuments`: Add or remove multiple documents\n' +
      '  - action: "add" | "remove"\n' +
      '  - documentIds: array of document IDs\n\n' +
      '- `handleProfileImages`: Manage profile images\n' +
      '  - action: "add" | "remove" | "replace"\n' +
      '  - imageUrl: new image URL\n' +
      '  - oldImageUrl: required when action is "replace"\n\n' +
      '- `handlePosition`: Manage employee positions\n' +
      '  - action: "add" | "remove" | "replace"\n' +
      '  - positionId: position ID\n' +
      '  - oldPositionId: required when action is "replace"\n\n' +
      '- `departmentId`: Change department (validates belongs to company)\n' +
      '- `areaId`: Change area (validates belongs to department and company)\n\n' +
      '**Important validations:**\n' +
      '- Cannot change department and area simultaneously\n' +
      '- Position must belong to specified company\n' +
      "- Area must belong to employee's current department\n" +
      '- All changes are logged in history',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Employee updated successfully:\n' +
      '- Returns updated employee object\n' +
      '- Changes registered in history\n' +
      '- All validations passed',
    type: User,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n\n' +
      '**For document operations:**\n' +
      '- Document(s) not found\n' +
      '- Document not assigned to employee (when removing)\n\n' +
      '**For profile image operations:**\n' +
      '- Old image URL required for replace action\n' +
      '- Image not found in employee profile (when removing/replacing)\n\n' +
      '**For position operations:**\n' +
      '- Old position ID required for replace action\n' +
      '- Position not found in employee (when removing/replacing)\n' +
      '- Position does not belong to company\n\n' +
      '**For department/area changes:**\n' +
      '- Cannot change department and area at the same time\n' +
      '- Department already assigned\n' +
      '- Department does not belong to company\n' +
      '- Area already assigned\n' +
      "- Area does not belong to employee's department\n" +
      '- Area does not belong to company',
  })
  @ApiResponse({
    status: 404,
    description:
      '❌ Not Found – Possible causes:\n' +
      '- Employee not found in specified company\n' +
      '- Department not found\n' +
      '- Area not found\n' +
      '- Position not found\n' +
      '- Document(s) not found',
  })
  @UsePipes(new JoiValidationPipe(updateEmployeeSchema))
  @Patch(':companyId/:id')
  async updateEmployee(
    @Param('companyId') companyId: string,
    @Param('id') id: string,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
  ) {
    return await this.employeesService.updateEmployee(companyId, id, updateEmployeeDto);
  }

  @Version('1')
  @ApiOperation({
    summary: 'Handle employee status',
    description:
      'Activates or deactivates an employee with full audit trail:\n\n' +
      '**Actions:**\n' +
      '- `activate`: Reactivates an inactive employee\n' +
      '- `deactivate`: Deactivates an active employee\n\n' +
      '**Process:**\n' +
      '- Validates employee exists in specified company\n' +
      '- Verifies current status is different from target status\n' +
      '- Creates status change history record with:\n' +
      '  - Action performed\n' +
      '  - Justification (required)\n' +
      '  - Supporting documents (optional)\n' +
      '  - User who made the change\n' +
      '  - Timestamp\n' +
      '  - Previous and new status\n' +
      '- Updates employee status\n' +
      '- Links status change record to employee\n\n' +
      '**Required fields:**\n' +
      '- action: "activate" | "deactivate"\n' +
      '- justification: Reason for status change\n' +
      '- documents: Optional array of supporting document IDs',
  })
  @ApiOkResponse({
    status: 200,
    description:
      '✅ Employee status changed successfully:\n' +
      '- Returns updated employee with new status\n' +
      '- Status change recorded in history\n' +
      '- Audit trail created with timestamp and user',
    type: User,
  })
  @ApiResponse({
    status: 400,
    description:
      '❌ Bad Request – Possible causes:\n' +
      '- Employee already in target status (already activated/deactivated)\n' +
      '- Invalid action value\n' +
      '- Missing required justification\n' +
      '- Supporting document(s) not found',
  })
  @ApiResponse({
    status: 404,
    description:
      '❌ Not Found – Possible causes:\n' +
      '- Employee not found in specified company\n' +
      '- Supporting document(s) not found',
  })
  @UsePipes(new JoiValidationPipe(handleEmployeeStatusSchema))
  @Patch('handle-status/:companyId/:id')
  async handleStatusEmployee(
    @Param('companyId') companyId: string,
    @Param('id') id: string,
    @Body() handleEmployeeStatusDto: HandleEmployeeStatusDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user._id;

    return await this.employeesService.handleStatusEmployee(
      companyId,
      id,
      handleEmployeeStatusDto,
      userId,
    );
  }
}
