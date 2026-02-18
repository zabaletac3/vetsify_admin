import { PartialType } from '@nestjs/swagger';

import { Parents } from '../../schemas/parents.schema';

export class CreateParentsDto extends Parents {}

export class UpdateParentsDto extends PartialType(CreateParentsDto) {}
