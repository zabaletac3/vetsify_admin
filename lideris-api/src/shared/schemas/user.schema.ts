import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Gender } from '@shared/enum/generic.enum';

import { Company } from './company.schema';
import { Position } from './position.schema';
import { SalaryConfig } from './salary-config.schema';
import { Department } from './deparment.schema';
import { Area } from './area.schema';

export type UserDocument = HydratedDocument<User>;

export class LoginHistory {
  @ApiProperty({ type: String, required: true, example: '192.168.1.1' })
  @Prop({ type: String, required: true })
  ip: string;

  @ApiProperty({
    type: String,
    required: true,
    example:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  })
  @Prop({ type: String, required: true })
  agent: string;

  @ApiProperty({ type: Date, required: true, example: Date.now() })
  @Prop({ type: Date, required: true })
  timestamp: Date;
}

export class HistoryApp {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: false })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'App 1' })
  @Prop({ type: String, required: true })
  name: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  timestamp: Date;
}

export class FavoriteApp {
  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: false })
  companyId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: 'App 1' })
  @Prop({ type: String, required: true })
  name: string;
}

@Schema({
  timestamps: true,
  collection: 'users',
})
export class User {
  @ApiProperty({ type: [String], required: true, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Company.name, required: true })
  companies: Types.Array<Types.ObjectId>;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Company.name, required: false })
  companySelected: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Department.name, required: false })
  departmentId: Types.ObjectId;

  @ApiProperty({ type: String, required: true, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: Area.name, required: false })
  areaId: Types.ObjectId;

  @Prop({ type: String, required: false })
  fullName: string;

  @ApiProperty({ type: String, required: false, example: 'John' })
  @Prop({ type: String, required: false })
  name?: string;

  @ApiProperty({ type: String, required: false, example: 'Doe' })
  @Prop({ type: String, required: false })
  lastName?: string;

  @ApiProperty({ type: String, required: true, example: 'johnDoe' })
  @Prop({ type: String, required: true })
  userName: string;

  @ApiProperty({ type: String, required: false, example: '+3499134912' })
  @Prop({ type: String, required: false })
  phone: string;

  @ApiProperty({ type: String, required: false, example: '+3499134912' })
  @Prop({ type: String, required: false })
  secondaryPhone: string;

  @ApiProperty({ type: String, required: true, example: 'johnDoe@test.com' })
  @Prop({ type: String, required: true, unique: true })
  email: string;

  @ApiProperty({ type: String, required: false, example: 'CC' })
  @Prop({ type: String, required: false })
  documentType: string;

  @ApiProperty({ type: String, required: false, example: '1123466758' })
  @Prop({ type: String, required: false })
  documentNumber: string;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  birthDate: Date;

  @ApiProperty({ type: String, required: false, example: 'single' })
  @Prop({ type: String, required: false })
  maritalStatus: string;

  @ApiProperty({ type: String, required: false, example: 'Colombia' })
  @Prop({ type: String, required: false })
  country: string;

  @ApiProperty({ type: String, required: false, example: 'Barranquilla' })
  @Prop({ type: String, required: false })
  city: string;

  @ApiProperty({ type: String, required: false, example: 'Atlantico' })
  @Prop({ type: String, required: false })
  region: string;

  @ApiProperty({ type: String, required: false, example: '123456' })
  @Prop({ type: String, required: false })
  address: string;

  @ApiProperty({ type: String, required: false, example: Gender.MALE })
  @Prop({ type: String, required: false, enum: Gender })
  gender: Gender;

  @ApiProperty({ type: Date, required: false, example: new Date() })
  @Prop({ type: Date, required: false })
  hiringDate: Date;

  @ApiProperty({ type: String, required: false, example: '123456asdasda' })
  @Prop({ type: String, required: false })
  password: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
  })
  @Prop({ type: [String], required: false, default: [] })
  profileImages: string[];

  @ApiProperty({ type: String, required: false, example: '123456' })
  @Prop({ type: String, required: false })
  otpCode: string;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  otpCodeExpiredAt: Date;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  lastOtpAttempt: Date;

  @ApiProperty({ type: Number, required: false, example: 0 })
  @Prop({ type: Number, required: false, default: 0 })
  otpAttempts: number;

  @ApiProperty({ type: Boolean, required: true, default: true })
  @Prop({ type: Boolean, required: true, default: true })
  isActive: boolean;

  @ApiProperty({
    type: [LoginHistory],
    required: false,
    example: [
      {
        ip: '192.168.1.1',
        agent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        timestamp: Date.now(),
      },
    ],
  })
  @Prop({
    type: [LoginHistory],
    required: false,
    default: [],
  })
  loginHistory: LoginHistory[];

  @ApiProperty({ type: [String], required: false, example: ['permission1', 'permission2'] })
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Permission' }], required: false })
  permissions: Types.ObjectId[];

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Role', required: false })
  role: Types.ObjectId;

  @ApiProperty({ type: [String], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: Position.name, required: false })
  position: Types.Array<Types.ObjectId>;

  @ApiProperty({ type: String, required: false, example: new Types.ObjectId() })
  @Prop({ type: SchemaTypes.ObjectId, ref: SalaryConfig.name, required: false })
  salaryConfig: Types.ObjectId;

  @ApiProperty({ type: Boolean, required: false, example: false })
  @Prop({ type: Boolean, required: false, default: false })
  hasTwoFactorAuth: boolean;

  @ApiProperty({ type: Date, required: false, example: Date.now() })
  @Prop({ type: Date, required: false })
  deletedAt: Date;

  @ApiProperty({ type: Boolean, required: false, example: false })
  @Prop({ type: Boolean, required: false, default: false })
  changePasswordRequested: boolean;

  @ApiProperty({
    type: [FavoriteApp],
    required: false,
    example: [{ companyId: new Types.ObjectId(), name: 'App 1' }],
  })
  @Prop({ type: [FavoriteApp], required: false, default: [] })
  favoriteApps: FavoriteApp[];

  @ApiProperty({
    type: [HistoryApp],
    required: false,
    example: [{ companyId: new Types.ObjectId(), name: 'App 1', timestamp: Date.now() }],
  })
  @Prop({ type: [HistoryApp], required: false, default: [] })
  historyApps: HistoryApp[];

  // private
  @Prop({ type: String, required: false })
  pendingEmail: string;

  @Prop({ type: Boolean, required: false, default: false })
  requestMailChange: boolean;

  @ApiProperty({ type: [Types.ObjectId], required: false, example: [new Types.ObjectId()] })
  @Prop({ type: [SchemaTypes.ObjectId], ref: 'Documents', required: false })
  documents: Types.ObjectId[];

  @Prop({ type: String, required: false })
  serial: string;

  @Prop({ type: String, default: 'PurchaseWorkflowHistory' })
  historyType: string;

  @Prop({ type: [SchemaTypes.ObjectId], ref: 'PurchaseWorkflowHistory', default: [] })
  history: Types.ObjectId[];

  @Prop({ type: [SchemaTypes.ObjectId], ref: 'StatusChangeHistory', default: [] })
  statusHistory: Types.ObjectId[];
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ deletedAt: 1, companies: 1, createdAt: -1 });
UserSchema.index({ deletedAt: 1, companies: 1, _id: 1 });
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ documentNumber: 1 }, { unique: true });
UserSchema.index({ companies: 1, isActive: 1 });
UserSchema.index({ companySelected: 1 });
UserSchema.index(
  {
    name: 'text',
    email: 'text',
    userName: 'text',
    phone: 'text',
    documentNumber: 'text',
    fullName: 'text',
  },
  {
    name: 'user_search_index',
    weights: {
      email: 10,
      documentNumber: 8,
      fullName: 5,
      name: 3,
    },
  },
);

UserSchema.pre('save', function (next) {
  if (!this.serial) {
    this.serial = `EMP-${this._id.toString().slice(-4).toUpperCase()}`;
  }
  next();
});
