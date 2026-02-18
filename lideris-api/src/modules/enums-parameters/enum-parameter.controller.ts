import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
  Version,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import CreateEnumParameterDto from '@shared/dtos/enums-parameter/create-enum-parameter.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import PaginationDto from '@shared/dtos/pagination.dto';
import { UpdateEnumParameterDto } from '@shared/dtos/enums-parameter/update-enum-parameter.dto';
import UpdateEnumParameterValueDto from '@shared/dtos/enums-parameter/update-enum-parameter-value.dto';
import { EnumParameter } from '@shared/schemas/enum-parameter.schema';
import { EnumParameterAction } from '@shared/enum/enum-parameter.enum';
import { Types } from 'mongoose';
import { ApiPaginatedResponse } from '@shared/decorators/paginated.decorator';

import { updateEnumParameterSchema, updateEnumParameterValueSchema } from './joiValidation';
import { EnumParameterService } from './enum.parameter.service';

@ApiTags('enums-parameters')
@ApiBearerAuth()
@Controller('enums-parameters')
export class EnumParameterController {
  constructor(private readonly enumParameterService: EnumParameterService) {}

  /*@Version('1')
    @Post()
    create(@Body() createEnumParameterDto: CreateEnumParameterDto) {
      return this.enumParameterService.create(createEnumParameterDto);
    }*/

  /**
   * Get all enum parameters
   * @param pagination
   * @returns EnumParameter[]
   */
  @Version('1')
  @ApiOperation({ summary: 'Get all enum parameters' })
  @ApiPaginatedResponse(EnumParameter)
  @Get()
  findAll(@Query() pagination: PaginationDto) {
    return this.enumParameterService.findAll(pagination);
  }

  /**
   * Get an enum parameter by ID
   * @param id
   * @returns EnumParameter
   */
  @Version('1')
  @ApiOperation({ summary: 'Get an enum parameter by ID' })
  @ApiOkResponse({
    status: 200,
    description: 'The enum parameter has been successfully retrieved.',
    type: EnumParameter,
  })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.enumParameterService.findOne(id);
  }

  /**
   * Get an enum parameter by company ID
   * @param companyId
   * @returns EnumParameter[]
   */
  @Version('1')
  @ApiOperation({ summary: 'Get an enum parameter by company ID' })
  @ApiQuery({
    name: 'pagination',
    type: PaginationDto,
    required: true,
  })
  @Get('company/:companyId')
  @ApiPaginatedResponse(EnumParameter)
  getEnumParameterByCompanyId(
    @Param('companyId') companyId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.enumParameterService.getEnumParameterByCompanyId(companyId, pagination);
  }

  /**
   * Get an enum parameter by company ID and enum name
   * @param companyId
   * @query enumName
   * @returns EnumParameter
   */
  @Version('1')
  @ApiOperation({ summary: 'Get an enum parameter by company ID and enum name' })
  @ApiOkResponse({
    status: 200,
    description: 'The enum parameters have been successfully retrieved.',
    type: EnumParameter,
  })
  @Get('enum-name-company/:companyId')
  getEnumParameterByEnumNameAndCompanyId(
    @Query('enumName') enumName: string,
    @Param('companyId') companyId: string,
  ) {
    return this.enumParameterService.getEnumParameterByEnumNameAndCompanyId(enumName, companyId);
  }

  /**
   * Update an enum parameter description
   * @param id
   * @param updateEnumParameterDto
   * @returns EnumParameter
   */
  @Version('1')
  @ApiOperation({ summary: 'Update an enum description' })
  @ApiOkResponse({
    status: 200,
    description: 'The enum description has been successfully updated.',
    type: EnumParameter,
  })
  @UsePipes(new JoiValidationPipe(updateEnumParameterSchema))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateEnumParameterDto: UpdateEnumParameterDto) {
    return this.enumParameterService.update(id, updateEnumParameterDto);
  }

  /**
   * Update an enum parameter values
   * @param enumParameterId
   * @param updateEnumParameterValueDto
   * @returns EnumParameter
   */
  @Version('1')
  @ApiOperation({ summary: 'Update an enum parameter values' })
  @ApiOkResponse({
    status: 200,
    description: 'The enum parameter values have been successfully updated.',
    type: EnumParameter,
  })
  @ApiBody({
    description: 'Update an enum parameter values',
    type: UpdateEnumParameterValueDto,
    examples: {
      new_value: {
        description: 'Add a new value to the enum',
        value: {
          companyId: new Types.ObjectId(),
          value: 'doctor',
          action: EnumParameterAction.NEW_VALUE,
        },
      },
      update: {
        description: 'Update a value of the enum',
        value: {
          companyId: new Types.ObjectId(),
          valueId: new Types.ObjectId(),
          value: 'doctor',
          action: EnumParameterAction.UPDATE,
        },
      },
      agregate: {
        description: 'Enable a value in the enum',
        value: {
          companyId: new Types.ObjectId(),
          valueId: new Types.ObjectId(),
          action: EnumParameterAction.AGREGATE,
        },
      },
      remove: {
        description: 'Disable a value in the enum',
        value: {
          companyId: new Types.ObjectId(),
          valueId: new Types.ObjectId(),
          action: EnumParameterAction.REMOVE,
        },
      },
      default: {
        description: 'Set a value as default in the enum',
        value: {
          companyId: new Types.ObjectId(),
          valueId: new Types.ObjectId(),
          action: EnumParameterAction.DEFAULT,
        },
      },
    },
  })
  @UsePipes(new JoiValidationPipe(updateEnumParameterValueSchema))
  @Patch('update-enum-values/:enumParameterId')
  updateEnumValues(
    @Param('enumParameterId') enumParameterId: string,
    @Body() updateEnumParameterValueDto: UpdateEnumParameterValueDto,
  ) {
    return this.enumParameterService.updateEnumParameterItem(
      enumParameterId,
      updateEnumParameterValueDto,
    );
  }
}
