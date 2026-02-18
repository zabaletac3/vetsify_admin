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
  ApiOkResponse,
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBody,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { UpdateUserDto } from '@shared/dtos/users/update-user.dto';
import AssignedRoleDto from '@shared/dtos/users/assigned-role.dto';
import { User } from '@shared/schemas/user.schema';
import AssignedPositionDto from '@shared/dtos/users/assigned-position.dto';
import AssignedSalaryConfigDto from '@shared/dtos/users/assigned-salary-config.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { ChangeUserPasswordDto } from '@shared/dtos/users/change-user-password-.dto';
import { extractTokenFromHeader } from '@shared/utils/extrac-token-from-header.util';
import { Request } from 'express';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { AdminRegisterUserDto } from '@shared/dtos/users/register-user.dto';
import { FilterUsersDto } from '@shared/dtos/users/filter-users.dto';
import { ChangeEmailDto, ChangeEmailRequestDto } from '@shared/dtos/users/change-email.dto';
import { UserAppAndParentDto } from '@shared/dtos/users/user-app-and-parent.dto';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';
import { PositionScopeFilterDto } from '@shared/dtos/companies/position-scope-filter.dto';
import { AbacFilter } from '@shared/decorators';
import { AbacFilter as AbacFilterInterface } from '@shared/interfaces/abac-filter.interface';

import { UsersService } from './users.service';
import {
  assignRoleToUserSchema,
  assignPositionToUserSchema,
  assignSalaryConfigToUserSchema,
  updateUserSchema,
  changeUserPasswordSchema,
  registerUserSchema,
  changeEmailSchema,
  changeEmailRequestSchema,
} from './joiValidation';
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('assign-role')
  @Version('1')
  @ApiOperation({
    summary: 'Assign a role to a user',
    description:
      'Assigns a specific role to a user. Only accessible by super-admin, owner, admin, and rrhh roles.',
  })
  @ApiBody({
    type: AssignedRoleDto,
    description: 'Role assignment data containing userId and roleId',
    required: true,
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'Role successfully assigned to user',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data or validation failed',
  })
  @UsePipes(new JoiValidationPipe(assignRoleToUserSchema))
  async assignRoleToUser(@Body() assignRoleDto: AssignedRoleDto) {
    return this.usersService.assignRoleToUser(assignRoleDto);
  }

  @Post('assign-position')
  @Version('1')
  @ApiOperation({
    summary: 'Assign a position to a user',
    description:
      'Assigns a specific position to a user. Only accessible by super-admin and owner roles.',
  })
  @ApiBody({
    type: AssignedPositionDto,
    description: 'Position assignment data',
    required: true,
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'Position successfully assigned to user',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data or validation failed',
  })
  @UsePipes(new JoiValidationPipe(assignPositionToUserSchema))
  async assignPositionToUser(@Body() assignPositionDto: AssignedPositionDto) {
    return await this.usersService.assignPositionToUser(assignPositionDto);
  }

  @Post('assign-salary-config')
  @Version('1')
  @ApiOperation({
    summary: 'Assign salary configuration to a user',
    description:
      'Assigns a specific salary configuration to a user. Only accessible by super-admin and owner roles.',
  })
  @ApiBody({
    type: AssignedSalaryConfigDto,
    description: 'Salary configuration assignment data',
    required: true,
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'Salary configuration successfully assigned to user',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid input data or validation failed',
  })
  @UsePipes(new JoiValidationPipe(assignSalaryConfigToUserSchema))
  async assignSalaryConfigToUser(@Body() assignSalaryConfigDto: AssignedSalaryConfigDto) {
    return await this.usersService.assignSalaryConfigToUser(assignSalaryConfigDto);
  }

  @Post('register-user')
  @Version('1')
  @ApiOperation({
    summary: 'Register a new user',
    description: 'Registration of users by an administrator or super administrator',
  })
  @ApiBody({
    type: AdminRegisterUserDto,
    description: 'User data to register',
    required: true,
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'User successfully registered',
  })
  @UsePipes(new JoiValidationPipe(registerUserSchema))
  async registerUser(@Body() registerUserDto: AdminRegisterUserDto) {
    return await this.usersService.registerUserAdmin(registerUserDto);
  }

  @Post('change-email')
  @Version('1')
  @UsePipes(new JoiValidationPipe(changeEmailSchema))
  @ApiOperation({ summary: 'Change user email' })
  @ApiResponse({ status: 200, description: 'Email changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Email already in use' })
  @ApiResponse({ status: 404, description: 'Email does not match verification target' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiBody({
    type: ChangeEmailDto,
    description: 'Change email data',
    required: true,
  })
  async changeEmail(@Body() changeEmailDto: ChangeEmailDto) {
    return await this.usersService.changeEmail(changeEmailDto);
  }

  @Post('change-email-request')
  @Version('1')
  @UsePipes(new JoiValidationPipe(changeEmailRequestSchema))
  @ApiOperation({ summary: 'Change user email request' })
  @ApiResponse({ status: 200, description: 'Email sent successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async changeEmailRequest(@Body() changeEmailRequestDto: ChangeEmailRequestDto) {
    return await this.usersService.changeEmailRequest(changeEmailRequestDto);
  }

  @Post('new-email-request')
  @Version('1')
  @UsePipes(new JoiValidationPipe(changeEmailSchema))
  @ApiOperation({ summary: 'Validate new email and OTP' })
  @ApiResponse({ status: 200, description: 'Email sent successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async sendOptToNewMail(@Body() changeNewEmailRequestDto: ChangeEmailDto) {
    return await this.usersService.sendOptToNewMail(changeNewEmailRequestDto);
  }

  @Post('register-user-application-activity/:appName')
  @Version('1')
  @ApiOperation({ summary: 'Register user application activity' })
  @ApiResponse({ status: 200, description: 'User application activity registered successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async registerUserApplicationActivity(@Param('appName') appName: string, @Req() req: Request) {
    const token = extractTokenFromHeader(req);

    const user = decodeJWTToken(token);

    return await this.usersService.registerUserApplicationActivity(user.id, appName);
  }

  @Get()
  @Version('1')
  @ApiOperation({
    summary: 'Get all users',
    description:
      'Retrieves a paginated list of all users. Only accessible by super-admin and owner roles.',
  })
  @ApiPaginatedResponse(User)
  async getAllUsers(
    @Query() paginationDto: PaginationDto,
    @Query() filterUsersDto: FilterUsersDto,
    @AbacFilter() abacFilters: AbacFilterInterface,
  ) {
    return await this.usersService.findAllUsers(paginationDto, filterUsersDto, abacFilters);
  }

  @Get(':id')
  @Version('1')
  @ApiOperation({ summary: 'Get user information by ID' })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'User found successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getUserById(@Param('id') id: string) {
    return await this.usersService.findUserById(id);
  }

  @Get(':id/apps-and-parents')
  @Version('1')
  @ApiOperation({ summary: 'Get user information by ID with apps and parents' })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: UserAppAndParentDto,
    description: 'User found successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getUserWithAppsAndParents(@Param('id') id: string) {
    return await this.usersService.getUserWithAppsAndParents(id);
  }
  @Patch(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Update user information',
    description: 'Updates user details. Only accessible by super-admin and owner roles.',
  })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiBody({
    type: UserAppAndParentDto,
    description: 'User data to update',
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'User updated successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid data provided',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  @UsePipes(new JoiValidationPipe(updateUserSchema))
  async updateUser(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return await this.usersService.updateUser(id, updateUserDto);
  }

  @Delete(':id')
  @Version('1')
  @ApiOperation({
    summary: 'Delete user',
    description: 'Deletes a user from the system. Only accessible by super-admin and owner roles.',
  })
  @ApiParam({
    name: 'id',
    description: 'User unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    type: User,
    description: 'User deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async deleteUser(@Param('id') id: string) {
    return await this.usersService.deleteUser(id);
  }

  @Post('change-password')
  @Version('1')
  @UsePipes(new JoiValidationPipe(changeUserPasswordSchema))
  @ApiOperation({ summary: 'Change user password' })
  @ApiResponse({ status: 200, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Password does not meet requirements' })
  @ApiBody({
    type: ChangeUserPasswordDto,
    description: 'Change user password data',
    required: true,
  })
  async changePassword(@Req() req: Request, @Body() changeUserPasswordDto: ChangeUserPasswordDto) {
    const token = extractTokenFromHeader(req);

    const user = decodeJWTToken(token);

    return await this.usersService.changePassword(user.id, changeUserPasswordDto);
  }
}
