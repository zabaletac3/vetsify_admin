import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { decodeJWTToken } from '@shared/utils/decode-jwt.util';
import { generateJWTToken } from '@shared/utils/generate-jwt.util';
import { Model } from 'mongoose';
import LoginTwoFactorDto from '@shared/dtos/auth/login-two-factor-auth';
import { DateTime } from 'luxon';

import { UsersService } from '../users/users.service';

import { AuthService } from './auth.service';

@Injectable()
export class TwoFactorAuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  /**
   * Login with two factor auth
   * @param loginTwoFactorDto - DTO containing token and OTP code
   * @returns Object containing user and token
   * @throws HttpException if user not found or OTP invalid
   */
  async loginTwoFactorAuth(loginTwoFactorDto: LoginTwoFactorDto) {
    try {
      const user = decodeJWTToken(loginTwoFactorDto.token.trim());

      if (!user.id) {
        throw new HttpException('USER NOT FOUND.', HttpStatus.NOT_FOUND);
      }

      const userDatabase = await this.usersService.findUserById(user.id);

      // Control of attempts
      if (this.isOtpBlocked(userDatabase)) {
        throw new HttpException(
          'Too many attempts. Please try generating a new OTP.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (!userDatabase || userDatabase.otpCode === '') {
        throw new HttpException(
          'OTP not found or already used. Please try generating a new one.',
          HttpStatus.NOT_FOUND,
        );
      }

      // Validate OTP and sum attempts maximum
      const isOtpValid = await this.validateAndTrackOtp(userDatabase, loginTwoFactorDto.otpCode);

      if (!isOtpValid) {
        throw new HttpException('Invalid OTP', HttpStatus.BAD_REQUEST);
      }

      // Reset attempts when authenticated correctly
      await this.resetOtpAttempts(userDatabase);

      const tokenAuthenticated = generateJWTToken(
        {
          id: user.id.toString(),
          role: user.role,
        },
        undefined,
        7,
      );

      try {
        await this.usersService.updateUser(userDatabase._id.toString(), { otpCode: '' });
      } catch (error) {
        throw new HttpException('Failed to update user', HttpStatus.INTERNAL_SERVER_ERROR);
      }

      const userWithModules = this.usersService.transDataWithAppsAndParents(userDatabase);

      return {
        user: userWithModules,
        token: tokenAuthenticated,
        tokenExpireAt: DateTime.now().plus({ days: 7 }).toString(),
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Validate OTP and increment attempts
   * @param user - User document
   * @param submittedOtp - Submitted OTP code
   * @returns Boolean indicating if OTP is correct
   */
  private async validateAndTrackOtp(user: UserDocument, submittedOtp: string): Promise<boolean> {
    // Verify if OTP is correct
    const isOtpCorrect = user.otpCode === submittedOtp;

    if (!isOtpCorrect) {
      // Increment attempts failed
      await this.incrementOtpAttempts(user);
    }

    return isOtpCorrect;
  }

  /**
   * Check if OTP is blocked
   * @param user - User document
   * @returns Boolean indicating if OTP is blocked
   */
  private isOtpBlocked(user: UserDocument): boolean {
    // Block if has exceeded 3 attempts in the last minute
    if (user.otpAttempts >= 3 && user.lastOtpAttempt) {
      const blockTime = DateTime.fromJSDate(user.lastOtpAttempt).plus({ minutes: 1 });

      return DateTime.now() < blockTime;
    }

    return false;
  }

  /**
   * Increment attempts failed
   * @param user - User document
   */
  private async incrementOtpAttempts(user: UserDocument): Promise<void> {
    const currentAttempts = user.otpAttempts || 0;
    const newAttempts = currentAttempts + 1;

    const newLastOtpAttempt = new Date();

    await this.userModel.findByIdAndUpdate(user._id, {
      otpAttempts: newAttempts,
      lastOtpAttempt: newLastOtpAttempt,
    });
  }

  /**
   * Reset attempts
   * @param user - User document
   */
  private async resetOtpAttempts(user: UserDocument): Promise<void> {
    await this.usersService.updateUser(user._id.toString(), {
      otpAttempts: 0,
      lastOtpAttempt: null,
    });
  }
}
