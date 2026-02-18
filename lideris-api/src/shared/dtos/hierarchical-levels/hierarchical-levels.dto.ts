import { ApiProperty, PartialType } from '@nestjs/swagger';
import { ArrayFieldActionType, ArrayFieldType } from '@shared/enum/hierarchical-levels.enum';

export class CreateHierarchicalLevelDto {
  @ApiProperty({ type: String, required: true, example: 'Director' })
  name: string;

  @ApiProperty({ type: String, required: true, example: 'Executive level description' })
  description: string;

  @ApiProperty({ type: Number, required: true, example: 1 })
  order: number;

  @ApiProperty({ type: [String], required: false, example: ['Leadership', 'Strategic Planning'] })
  competencies?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    example: ['Budget Management', 'Team Supervision'],
  })
  responsibilities?: string[];
}

export class UpdateHierarchicalLevelDto extends PartialType(CreateHierarchicalLevelDto) {
  @ApiProperty({ type: Boolean, required: false, example: true })
  isActive?: boolean;
}

export class HandleArrayFieldDto {
  @ApiProperty({
    enum: ArrayFieldActionType,
    required: true,
    example: ArrayFieldActionType.ADD,
    description: 'Action to perform: add, remove, or update',
  })
  action: ArrayFieldActionType;

  @ApiProperty({
    enum: ArrayFieldType,
    required: true,
    example: ArrayFieldType.COMPETENCIES,
    description: 'Field to modify: competencies or responsibilities',
  })
  field: ArrayFieldType;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['Leadership', 'Strategic Planning'],
    description: 'Items to add (required for add action)',
  })
  items?: string[];

  @ApiProperty({
    type: String,
    required: false,
    example: 'Leadership',
    description: 'Item to remove (required for remove action)',
  })
  itemToRemove?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'Old Leadership',
    description: 'Old item value (required for update action)',
  })
  oldItem?: string;

  @ApiProperty({
    type: String,
    required: false,
    example: 'New Leadership',
    description: 'New item value (required for update action)',
  })
  newItem?: string;
}

export class HierarchicalLevelPaginationDto {
  @ApiProperty({ type: Number, required: false, example: 10 })
  positionsLimit: number;
  @ApiProperty({ type: Number, required: false, example: 0 })
  positionsSkip: number;
  @ApiProperty({ type: String, required: false, example: 'name' })
  positionSearch: string;
  @ApiProperty({ type: Number, required: false, example: 10 })
  employeesLimit: number;
  @ApiProperty({ type: Number, required: false, example: 0 })
  employeesSkip: number;
  @ApiProperty({ type: String, required: false, example: 'name' })
  employeeSearch: string;
}
