import { ApiProperty } from '@nestjs/swagger';

export class AddModuleToCompanyDto {
  @ApiProperty({ type: String, required: true, example: '67f7f1210dc9f36cc8c0392d' })
  companyId: string;

  @ApiProperty({ type: String, required: true, example: '67f7f1210dc9f36cc8c0392d' })
  modulePermissionId: string;
}
