import { PartialType } from '@nestjs/swagger';

import { CreateClinicalFormatDto } from './create-clinical-format.dto';

export class UpdateClinicalFormatDto extends PartialType(CreateClinicalFormatDto) {}
