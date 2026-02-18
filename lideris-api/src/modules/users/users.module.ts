import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Role, RoleSchema } from '@shared/schemas/role.schema';
import { AuditLogs } from '@shared/schemas/supplier/supplier-audit-log.schema';
import { Position, PositionSchema } from '@shared/schemas/position.schema';
import { Parents, ParentsSchema } from '@shared/schemas/parents.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { AuditLogsSchema } from '@shared/schemas/supplier/supplier.schema';

import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: AuditLogs.name, schema: AuditLogsSchema },
      { name: Position.name, schema: PositionSchema },
      { name: Parents.name, schema: ParentsSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
