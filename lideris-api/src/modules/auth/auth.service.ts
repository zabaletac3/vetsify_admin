import { DateTime } from 'luxon';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import RegisterUserDto from '@shared/dtos/auth/register-user.dto';
import { validatePassword } from '@shared/utils/hash-password.util';
import { User } from '@shared/schemas/user.schema';
import ChangePasswordDto from '@shared/dtos/auth/change-password.dto';
import LoginDto from '@shared/dtos/auth/login.dto';
import { generateJWTToken } from '@shared/utils/generate-jwt.util';
import { generateOTP } from '@shared/utils/generate-otp';
import RecoveryPasswordRequestDto from '@shared/dtos/auth/recovery-password-request.dto';
import { Request } from 'express';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { EventEmitter2 } from '@nestjs/event-emitter';
import VerificationOtpDto from '@shared/dtos/auth/verification-otp.dto';
import ChangePasswordRequestDto from '@shared/dtos/auth/change-password-request.dto';
import { Parents } from '@shared/schemas/parents.schema';
import { Position } from '@shared/schemas/position.schema';
import { HierarchicalLevel } from '@shared/schemas/hierarchical-level.schema';
import changePasswordRequestDto from '@shared/dtos/auth/change-password-request.dto';
import changePasswordDto from '@shared/dtos/auth/change-password.dto';
import recoveryPasswordRequestDto from '@shared/dtos/auth/recovery-password-request.dto';
import verificationOtpDto from '@shared/dtos/auth/verification-otp.dto';
import { options, string, boolean } from 'joi';
import { async } from 'rxjs';

import { UsersService } from '../users/users.service';
import { CompaniesService } from '../companies/companies.service';

@ApiTags('auth')
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly eventEmitter: EventEmitter2,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    private readonly companyService: CompaniesService,
  ) {}

  /**
   * Registers a new user in the system
   * @param registerUser - DTO containing user registration information
   * @returns Newly created user object
   * @throws HttpException if registration fails
   */
  async createUserAuth(registerUser: RegisterUserDto) {
    try {
      const newUser = await this.usersService.createUser({
        fullName: registerUser.fullName,
        email: registerUser.email,
        password: registerUser.password,
        companies: [registerUser.companyId],
        userName: registerUser.userName,
        gender: registerUser.gender,
        area: registerUser.area,
        profileImages: registerUser.profileImages,
      });

      return newUser;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Gets the client IP address from the request
   * @param request - Express Request object
   * @returns Client IP address as string or 'unknown'
   */
  private getClientIp(request: Request): string {
    const forwardedFor = request.headers['x-forwarded-for'];

    return (
      (Array.isArray(forwardedFor)
        ? forwardedFor[0]
        : forwardedFor || request.socket.remoteAddress || request.ip
      )?.toString() || 'unknown'
    );
  }

  /**
   * Gets the user agent from the request headers
   * @param request - Express Request object
   * @returns User agent string or 'unknown'
   */
  private getUserAgent(request: Request): string {
    return request.headers['user-agent']?.toString() || 'unknown';
  }

  /**
   * Validates user authentication prerequisites
   * @param user - User object to validate
   * @throws HttpException if validation fails
   */
  private validateUserAuthPrerequisites(user: any): void {
    if (!user || user.deletedAt) {
      throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    }

    if (!user.position) {
      throw new HttpException('User does not have position assigned', HttpStatus.UNAUTHORIZED);
    }

    if (user.companies.length === 0) {
      throw new HttpException('User does not have companies assigned', HttpStatus.UNAUTHORIZED);
    }

    // Optimized user status validation
    if (!user.isActive) {
      const message = user.changePasswordRequested
        ? 'User inactive'
        : 'User disabled, contact administrator';

      throw new HttpException(message, HttpStatus.FORBIDDEN);
    }

    if (user.changePasswordRequested) {
      throw new HttpException('Change password requested', HttpStatus.FORBIDDEN);
    }
  }

  /**
   * Authenticates a user and generates an access token
   * @param loginDto - DTO containing login credentials
   * @param request - Express Request object
   * @returns Object containing user data, access token and token expiration
   * @throws HttpException if authentication fails
   */
  async loginUser(loginDto: LoginDto, request: Request) {
    try {
      const user = await this.usersService.findUserByEmail(loginDto.email);

      // Validate user prerequisites first (faster validations)
      this.validateUserAuthPrerequisites(user);

      // Validate password only after other validations pass
      const comparePassword = await validatePassword(loginDto.password, user.password);

      if (!comparePassword) {
        throw new HttpException('USER INVALID', HttpStatus.UNAUTHORIZED);
      }

      /** If user has two factor auth, send email with token to validate */
      if (user.hasTwoFactorAuth) {
        this.eventEmitter.emit('opt.sent', user._id.toString());

        const token = generateJWTToken(
          {
            id: user._id.toString(),
          },
          undefined,
          10,
        );

        await this.usersService.updateUser(user._id.toString(), {
          otpCodeExpiredAt: DateTime.now().plus({ minutes: 10 }).toUTC().toString(),
        });

        return {
          message: 'OPT FOR AUTHENTICATION SENT, VALIDATE YOUR EMAIL',
          tokenExpireAt: DateTime.now().plus({ minutes: 10 }).toString(),
          hasTwoFactorAuth: user.hasTwoFactorAuth || false,
          twoFactorToken: token,
        };
      }

      const clientIp = this.getClientIp(request);
      const userAgent = this.getUserAgent(request);

      const token = generateJWTToken({
        id: user._id.toString(),
      });

      const userUpdated = await this.userModel
        .findOneAndUpdate(
          {
            _id: user?._id,
          },
          {
            companySelected: user.companies.at(0)?._id || null,
            $push: {
              loginHistory: {
                ip: clientIp,
                agent: userAgent,
                timestamp: DateTime.now().toUTC().toString(),
              },
            },
          },
          { upsert: true },
        )
        .select('-password -otpCode -loginHistory -permissions -role')
        .populate({
          path: 'companySelected',
          model: Company.name,
          options: {
            lean: true,
          },
        })
        .populate({
          path: 'position',
          model: Position.name,
          populate: [
            {
              path: 'parentScopes.parentId',
              model: Parents.name,
              select: 'name',
              options: {
                lean: true,
              },
            },
            {
              path: 'hierarchicalLevelId',
              model: HierarchicalLevel.name,
              options: {
                lean: true,
                projection: { __v: 0, createdAt: 0, updatedAt: 0, positions: 0, users: 0 },
              },
            },
          ],
          options: {
            lean: true,
            projection: { __v: 0, createdAt: 0, updatedAt: 0 },
          },
        })
        .lean();

      return {
        user: userUpdated,
        token: token,
        tokenExpireAt: DateTime.now().plus({ days: 7 }).toString(),
      };
    } catch (e) {
      this.logger.error(`[loginUser]: ${e}`);
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Initiates password recovery process by generating OTP
   * @param recoveryPasswordRequestDto - DTO containing user email
   * @returns Object containing OTP code and its expiration time
   * @throws HttpException if user not found or process fails
   */
  async recoveryPasswordRequest(recoveryPasswordRequestDto: RecoveryPasswordRequestDto) {
    try {
      const otpCode = generateOTP();

      const user = await this.usersService.findUserByEmail(recoveryPasswordRequestDto?.email);

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }
      await this.usersService.updateUser(user._id.toString(), {
        otpCode,
        otpCodeExpiredAt: DateTime.now().plus({ minutes: 5 }).toUTC().toString(),
      });

      await this.usersService.updateUser(user._id.toString(), {
        otpCodeExpiredAt: DateTime.now().plus({ minutes: 10 }).toUTC().toString(),
      });

      this.eventEmitter.emit('otp-sent', user._id.toString());

      return {
        message: 'OPT FOR AUTHENTICATION SENT, VALIDATE YOUR EMAIL',
        otpCodeExpiredAt: DateTime.now().plus({ minutes: 10 }).toString(),
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Completes password recovery process by validating OTP and setting new password
   * @param changePasswordDto - DTO containing email, OTP and new password
   * @returns Object containing updated user data and new access token
   * @throws HttpException if OTP invalid/expired or process fails
   */
  async recoveryPassword(changePasswordDto: ChangePasswordDto) {
    try {
      const user = await this.usersService.findUserByEmail(changePasswordDto?.email);

      const role: any = user.role;

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }
      if (DateTime.fromISO(user.otpCodeExpiredAt.toString()) < DateTime.now()) {
        throw new HttpException('OTP EXPIRED, REQUEST ANOTHER ONE', HttpStatus.BAD_REQUEST);
      }

      if (changePasswordDto.otpCode !== user.otpCode) {
        throw new HttpException('OTP INVALID', HttpStatus.BAD_REQUEST);
      }

      const userWithPassword = await this.usersService.recoveryPassword(
        user._id.toString(),
        changePasswordDto?.password,
      );

      const token = generateJWTToken({
        id: user._id.toString(),
        role: role,
      });

      return {
        user: userWithPassword,
        token,
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Completes password recovery process by validating OTP and setting new password
   * @param ChangePasswordRequestDto - DTO containing email, actual password and newPassword
   * @returns Object containing updated user data and new access token
   * @throws HttpException if password invalid or process fails
   */
  async changePasswordRequest(changePasswordRequestDto: ChangePasswordRequestDto) {
    try {
      const user = await this.usersService.findUserByEmail(changePasswordRequestDto?.email);

      const role: any = user.role;

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      /** validate password */
      const comparePassword = await validatePassword(
        changePasswordRequestDto.actualPassword,
        user.password,
      );

      if (!comparePassword) {
        throw new HttpException('USER INVALID', HttpStatus.UNAUTHORIZED);
      }

      /** validate actual password is not the same as new password */
      if (changePasswordRequestDto.actualPassword === changePasswordRequestDto.newPassword) {
        throw new HttpException(
          'NEW PASSWORD AND ACTUAL PASSWORD CANNOT BE THE SAME',
          HttpStatus.BAD_REQUEST,
        );
      }

      /** validate new password */
      if (changePasswordRequestDto.newPassword !== changePasswordRequestDto.confirmNewPassword) {
        throw new HttpException(
          'NEW PASSWORD AND CONFIRM NEW PASSWORD DO NOT MATCH',
          HttpStatus.BAD_REQUEST,
        );
      }

      const userWithPassword = await this.usersService.recoveryPassword(
        user._id.toString(),
        changePasswordRequestDto?.newPassword,
        true,
        false,
      );

      const token = generateJWTToken({
        id: user._id.toString(),
        role: role,
      });

      return {
        user: userWithPassword,
        token,
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Resends the OTP code to the user's email
   * @param email - User's email
   * @returns Object containing OTP code and its expiration time
   * @throws HttpException if user not found or process fails
   */
  async resendOtpCodeByEmail(email: string) {
    try {
      const user = await this.usersService.findUserByEmail(email);

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const role: any = user?.role || '';

      this.eventEmitter.emit('opt.sent', user._id.toString());

      const token = generateJWTToken(
        {
          id: user._id.toString(),
          role: role?.name,
        },
        undefined,
        10,
      );

      await this.usersService.updateUser(user._id.toString(), {
        otpCodeExpiredAt: DateTime.now().plus({ minutes: 10 }).toUTC().toString(),
        otpAttempts: 0,
      });

      return {
        message: 'OPT FOR AUTHENTICATION SENT, VALIDATE YOUR EMAIL',
        tokenExpireAt: DateTime.now().plus({ minutes: 10 }).toString(),
        hasTwoFactorAuth: user.hasTwoFactorAuth || false,
        twoFactorToken: token,
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Verifies the OTP code for the user
   * @param verificationOtpDto - DTO containing email and OTP code
   * @returns True if OTP is valid, false otherwise
   * @throws HttpException if user not found or OTP expired/invalid
   */
  async OtpVerificationCode(verificationOtpDto: VerificationOtpDto): Promise<boolean> {
    try {
      const user = await this.userModel.findOne({ email: verificationOtpDto.email });

      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }

      const actualTime = DateTime.now();
      const otpExpireAt = DateTime.fromISO(user.otpCodeExpiredAt.toISOString());

      if (actualTime > otpExpireAt) {
        throw new HttpException('OTP EXPIRED, REQUEST ANOTHER ONE', HttpStatus.BAD_REQUEST);
      }

      if (!verificationOtpDto.otpCode || verificationOtpDto.otpCode !== user.otpCode) {
        throw new HttpException('OTP INVALID', HttpStatus.BAD_REQUEST);
      }

      await this.userModel.findOneAndUpdate(
        { email: verificationOtpDto.email },
        { $set: { otpAttempts: null, otpCode: null, otpCodeExpiredAt: null } },
      );

      return true;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
