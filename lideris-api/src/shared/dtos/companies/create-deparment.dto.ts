import { ApiProperty } from '@nestjs/swagger';

export default class CreateDepartmentDto {
  @ApiProperty({
    description: 'Name of the department',
    example: 'Cirugía Cardiovascular',
    type: String,
    required: true,
  })
  name: string;

  @ApiProperty({
    description: 'Detailed description of the department',
    example: 'Departamento especializado en procedimientos quirúrgicos cardiovasculares',
    type: String,
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: 'Company ID',
    type: String,
    required: true,
  })
  companyId: string;
}
