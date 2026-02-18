import { ApiProperty } from '@nestjs/swagger';
import { Department, Municipality } from '@shared/enum/supplier.enum';
export class BranchDto {
  @ApiProperty({ required: false })
  name: string;

  @ApiProperty({ required: false })
  address: string;

  @ApiProperty({ enum: Department, required: false })
  department: Department;

  @ApiProperty({ enum: Municipality, required: false })
  municipality: Municipality;

  @ApiProperty({ required: false })
  phone: string;
}
