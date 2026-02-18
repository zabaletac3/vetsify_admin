import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Permission, PermissionSchema } from '@shared/schemas/permission.schema';
import { Role, RoleSchema } from '@shared/schemas/role.schema';
import { ModulePermission, ModulePermissionSchema } from '@shared/schemas/module-permission.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { Apps, AppsSchema } from '@shared/schemas/apps.schema';
import { Parents, ParentsSchema } from '@shared/schemas/parents.schema';

import { CompaniesModule } from '../companies/companies.module';
import { UsersModule } from '../users/users.module';
import { AppsModule } from '../apps/apps.module';

import { RolesAndPermissionsController } from './roles-and-permissions.controller';
import { RolesAndPermissionsService } from './roles-and-permissions.service';
import { CollectionObservableService } from './collection-observable.service';
import { PermissionsService } from './permissions.service';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { PermissionsController } from './permissions.controller';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Role.name, schema: RoleSchema },
      { name: Permission.name, schema: PermissionSchema },
      { name: ModulePermission.name, schema: ModulePermissionSchema },
      { name: Company.name, schema: CompanySchema },
      { name: User.name, schema: UserSchema },
      { name: Position.name, schema: PositionSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Apps.name, schema: AppsSchema },
      { name: Parents.name, schema: ParentsSchema },
    ]),
    CompaniesModule,
    UsersModule,
    AppsModule,
  ],
  controllers: [RolesAndPermissionsController, RolesController, PermissionsController],
  providers: [
    RolesAndPermissionsService,
    CollectionObservableService,
    PermissionsService,
    RolesService,
  ],
  exports: [RolesAndPermissionsService, CollectionObservableService],
})
export class RolesAndPermissionsModule {}
