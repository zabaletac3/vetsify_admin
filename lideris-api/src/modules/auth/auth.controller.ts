import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Req,
  UsePipes,
  Version,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiOperation,
  ApiBadRequestResponse,
  ApiResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import RegisterUserDto from '@shared/dtos/auth/register-user.dto';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import LoginDto from '@shared/dtos/auth/login.dto';
import { Request } from 'express';
import RecoveryPasswordRequestDto from '@shared/dtos/auth/recovery-password-request.dto';
import ChangePasswordDto from '@shared/dtos/auth/change-password.dto';
import { User } from '@shared/schemas/user.schema';
import VerificationOtpDto from '@shared/dtos/auth/verification-otp.dto';
import LoginTwoFactorDto from '@shared/dtos/auth/login-two-factor-auth';
import { GoogleUserDto } from '@shared/dtos/auth/google-auth.dto';
import ChangePasswordRequestDto from '@shared/dtos/auth/change-password-request.dto';

import { AuthService } from './auth.service';
import {
  changePasswordRequestValidationSchema,
  changePasswordValidationSchema,
  loginTwoFactorValidationSchema,
  loginUserValidationSchema,
  loginWithGoogleValidationSchema,
  recoveryPasswordRequestValidationSchema,
  registerUserValidationSchema,
  verificationOtpValidationSchema,
} from './joi-schema';
import { TwoFactorAuthService } from './two-factor-auth.service';
import { GoogleAuthService } from './google-auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly twoFactorAuthService: TwoFactorAuthService,
    private readonly googleAuthService: GoogleAuthService,
  ) {}

  @Version('1')
  @UsePipes(new JoiValidationPipe(registerUserValidationSchema))
  @ApiOperation({
    summary: 'Register a new user',
    description: 'Creates a new user account in the system',
  })
  @ApiCreatedResponse({
    description: 'User has been successfully registered',
    type: RegisterUserDto,
    schema: {
      example: {
        id: '507f1f77bcf86cd799439011',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        createdAt: '2024-03-21T12:00:00Z',
      },
    },
  })
  @ApiBadGatewayResponse({
    description: 'Registration failed',
    schema: {
      example: {
        statusCode: 502,
        message: 'Unable to register user',
        error: 'Bad Gateway',
      },
    },
  })
  @Post('/register-user')
  async createUserAuth(@Body() registerUserDto: RegisterUserDto) {
    return await this.authService.createUserAuth(registerUserDto);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(loginUserValidationSchema))
  @ApiOperation({
    summary: 'User authentication',
    description:
      'Authenticates a user and returns user data with modules, access token and expiration date',
  })
  @ApiOkResponse({
    description: 'User successfully logged in',
    schema: {
      example: {
        user: {
          _id: '507f1f77bcf86cd799439011',
          fullName: 'John Doe',
          email: 'user@example.com',
          isActive: true,
          role: {
            _id: '507f1f77bcf86cd799439012',
            name: 'admin',
          },
          modules: ['users', 'notifications', 'reports'],
          companyId: ['507f1f77bcf86cd799439013'],
        },
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        tokenExpireAt: '2024-03-28T12:00:00Z',
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Update password to activate user',
    schema: {
      example: {
        statusCode: 403,
        message: 'USER INACTIVE',
        error: 'Forbidden',
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Change password requested',
    schema: {
      example: {
        statusCode: 403,
        message: 'CHANGE PASSWORD REQUESTED',
        error: 'Forbidden',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Authentication failed',
    schema: {
      example: {
        statusCode: 401,
        message: 'USER NOT FOUND',
        error: 'Unauthorized',
      },
    },
  })
  @ApiBadGatewayResponse({
    description: 'Login process failed',
    schema: {
      example: {
        statusCode: 400,
        message: 'Bad Request',
        error: 'Login failed',
      },
    },
  })
  @Post('/login-user')
  async loginUser(@Body() loginDto: LoginDto, @Req() request: Request) {
    const res = await this.authService.loginUser(loginDto, request);

    return res;
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(loginTwoFactorValidationSchema))
  @ApiNotFoundResponse({ description: 'The user not found' })
  @ApiBadRequestResponse({ description: 'The OTP code is invalid' })
  @ApiUnauthorizedResponse({
    content: {
      'application/json': {
        examples: {
          expiredToken: {
            summary: 'Token expired',
            value: {
              message: 'TOKEN_EXPIRED',
            },
          },
          invalidToken: {
            summary: 'Invalid token',
            value: {
              message: 'TOKEN_INVALID',
            },
          },
        },
      },
    },
  })
  @ApiOperation({
    summary: 'Login with two factor authentication',
    description: 'Logs in a user using two-factor authentication',
  })
  @ApiResponse({
    status: 200,
    example: {
      user: {
        id: '12345',
        name: 'John Doe',
        email: 'johndoe@example.com',
      },
      token:
        'ZCI6IjY3MmE0ZmNlYzRhNWJhODcxY2M1MDUwNiIsInJvbGUiOiJzdXBlckFkbWluIiwiaWF0IjoxNzMyODIxMjMzLCJ',
      tokenExpireAt: '2024-11-28T14:23:53.948-05:00',
    },
  })
  @Post('/login-two-factor')
  async loginTwoFactor(@Body() loginTwoFactorDto: LoginTwoFactorDto) {
    return await this.twoFactorAuthService.loginTwoFactorAuth(loginTwoFactorDto);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(recoveryPasswordRequestValidationSchema))
  @ApiOperation({
    summary: 'Request password recovery',
    description: "Sends an OTP code to user's email for password recovery",
  })
  @ApiOkResponse({
    description: 'OTP code successfully sent',
    schema: {
      example: {
        message: 'Recovery code sent to your email',
        success: true,
      },
    },
  })
  @ApiBadGatewayResponse({
    description: 'Failed to send OTP code',
    schema: {
      example: {
        statusCode: 502,
        message: 'Failed to send recovery code',
        error: 'Bad Gateway',
      },
    },
  })
  @Post('/recovery-password-request')
  async recoveryPassword(@Body() recoveryPasswordRequestDto: RecoveryPasswordRequestDto) {
    return await this.authService.recoveryPasswordRequest(recoveryPasswordRequestDto);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(changePasswordValidationSchema))
  @ApiOperation({
    summary: 'Change password',
    description: 'Updates user password using OTP verification',
  })
  @ApiOkResponse({
    description: 'Password successfully updated',
    type: User,
    schema: {
      example: {
        message: 'Password updated successfully',
        success: true,
        user: {
          id: '507f1f77bcf86cd799439011',
          email: 'user@example.com',
          updatedAt: '2024-03-21T12:00:00Z',
        },
      },
    },
  })
  @ApiBadGatewayResponse({
    description: 'Failed to update password',
    schema: {
      example: {
        statusCode: 502,
        message: 'Failed to update password',
        error: 'Bad Gateway',
      },
    },
  })
  @Post('/change-password')
  async changePassword(@Body() changePasswordDto: ChangePasswordDto) {
    return await this.authService.recoveryPassword(changePasswordDto);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(verificationOtpValidationSchema))
  @ApiNotFoundResponse({ description: 'The user not found' })
  @ApiBadRequestResponse({ description: 'The otp code expired, request another one' })
  @ApiOperation({
    summary: 'Verify OTP code',
    description: 'Verifies the OTP code for the user',
  })
  @ApiResponse({
    type: Boolean,
    example: true,
  })
  @Post('/verification-otp')
  async verificationOtp(@Body() verificationOtpDto: VerificationOtpDto) {
    return await this.authService.OtpVerificationCode(verificationOtpDto);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(changePasswordRequestValidationSchema))
  @ApiOperation({
    summary: 'Change password',
    description: 'Updates user password',
  })
  @ApiOkResponse({
    description: 'Password successfully updated',
    type: User,
    schema: {
      example: {
        message: 'Password updated successfully',
        success: true,
        user: {
          id: '507f1f77bcf86cd799439011',
          email: 'user@example.com',
          updatedAt: '2024-03-21T12:00:00Z',
        },
      },
    },
  })
  @ApiBadGatewayResponse({
    description: 'Failed to update password',
    schema: {
      example: {
        statusCode: 502,
        message: 'Failed to update password',
        error: 'Bad Gateway',
      },
    },
  })
  @Post('/change-password-request')
  async changePasswordRequest(@Body() changePasswordRequestDto: ChangePasswordRequestDto) {
    return await this.authService.changePasswordRequest(changePasswordRequestDto);
  }

  @Version('1')
  @ApiNotFoundResponse({ description: 'The user not found' })
  @ApiBadRequestResponse({ description: 'The email is invalid' })
  @ApiOperation({
    summary: 'Resend OTP code by email',
    description: "Resends the OTP code to the user's email",
  })
  @ApiResponse({
    status: 200,
    example: {
      user: {
        id: '12345',
        name: 'John Doe',
        email: 'johndoe@example.com',
      },
      token:
        'ZCI6IjY3MmE0ZmNlYzRhNWJhODcxY2M1MDUwNiIsInJvbGUiOiJzdXBlckFkbWluIiwiaWF0IjoxNzMyODIxMjMzLCJ',
      tokenExpireAt: '2024-11-28T14:23:53.948-05:00',
    },
  })
  @Post('/resend-otp-by-email/:email')
  async resendOtpByEmail(@Param('email') email: string) {
    return this.authService.resendOtpCodeByEmail(email);
  }

  @Version('1')
  @UsePipes(new JoiValidationPipe(loginWithGoogleValidationSchema))
  @ApiBadGatewayResponse({ description: 'The user login failed' })
  @Post('/google-login')
  async loginWithGoogle(@Body() googleUserDto: GoogleUserDto) {
    try {
      return await this.googleAuthService.loginWithGoogleId(googleUserDto);
    } catch (e) {
      throw new HttpException(e.message || 'Authentication failed', HttpStatus.BAD_REQUEST);
    }
  }
}
