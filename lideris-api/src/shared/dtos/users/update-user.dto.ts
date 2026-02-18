import { ApiProperty } from '@nestjs/swagger';
import { FavoriteApp, LoginHistory } from '@shared/schemas/user.schema';
import { Types } from 'mongoose';

export class UpdateUserDto {
  @ApiProperty({ type: String, required: false, example: 'John' })
  fullName?: string;

  @ApiProperty({ type: String, required: false, example: '+3499134912' })
  phone?: string;

  @ApiProperty({ type: String, required: false, example: 'johnDoe@test.com' })
  email?: string;

  @ApiProperty({ type: String, required: false, example: '123456asdasda' })
  password?: string;

  @ApiProperty({ type: Boolean, required: false, default: true })
  isActive?: boolean;

  @ApiProperty({ type: [String], required: false, example: ['permission1', 'permission2'] })
  permissions?: Types.ObjectId[];

  @ApiProperty({
    type: [String],
    required: false,
    example: [new Types.ObjectId(), new Types.ObjectId()],
  })
  modulesAllowed?: Types.ObjectId[];

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  companies?: Types.ObjectId[];

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  companySelected?: Types.ObjectId;

  @ApiProperty({ type: String, required: false, example: 'https://example.com/image.jpg' })
  profileImages?: string;

  @ApiProperty({
    type: [FavoriteApp],
    required: false,
    example: [{ companyId: new Types.ObjectId(), name: 'App 1' }],
  })
  addFavoriteApps?: FavoriteApp[];

  @ApiProperty({
    type: [FavoriteApp],
    required: false,
    example: [{ companyId: new Types.ObjectId(), name: 'App 1' }],
  })
  removeFavoriteApps?: FavoriteApp[];

  //private
  position?: Types.ObjectId[];
  salaryConfig?: Types.ObjectId;
  role?: Types.ObjectId;
  loginHistory?: LoginHistory[];
  otpCode?: string;
  otpCodeExpiredAt?: string;
  otpAttempts?: number;
  lastOtpAttempt?: Date;
}
