import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import constants from 'src/constants';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '@shared/schemas/user.schema';
import { Company, CompanySchema } from '@shared/schemas/company.schema';
import { HttpModule } from '@nestjs/axios';

import { UsersModule } from '../users/users.module';
import { CompaniesModule } from '../companies/companies.module';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TwoFactorAuthService } from './two-factor-auth.service';
import { GoogleAuthService } from './google-auth.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
    ]),
    UsersModule,
    JwtModule.register({
      global: true,
      secret: constants.JWT_SECRET,
    }),
    HttpModule,
    CompaniesModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, TwoFactorAuthService, GoogleAuthService],
  exports: [AuthService],
})
export class AuthModule {}
