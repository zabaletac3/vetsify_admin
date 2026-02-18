import { OmitType } from '@nestjs/swagger';
import { AppResponse } from '@shared/interfaces/apps.interface';
import { User } from '@shared/schemas/user.schema';

export class UserAppAndParentDto extends OmitType(User, ['loginHistory', 'password']) {
  apps: AppResponse[];
}
