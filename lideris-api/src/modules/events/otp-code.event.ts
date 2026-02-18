import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { generateOTP } from '@shared/utils/generate-otp';
import { Model, Types } from 'mongoose';
import { emailType, ResendProvider } from '@shared/providers/resend.provider';
import { DateTime } from 'luxon';
@Injectable()
export class OtpCodeEvent {
  private logger = new Logger(OtpCodeEvent.name);

  constructor(
    private readonly resendProvider: ResendProvider,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  @OnEvent('otp-sent')
  async sendOtpMail(userId: string) {
    try {
      const user = await this.userModel.findById(new Types.ObjectId(userId));

      if (!user) {
        this.logger.error('USER NOT FOUND');

        return;
      }

      const otpCode = generateOTP(6);

      await this.resendProvider.sendTemplateEmail({
        type: emailType.CODE_VERIFICATION,
        email: user?.email,
        subject: 'Código de autenticación en Lideris',
        param: {
          code: otpCode,
        },
      });

      user.otpCode = otpCode;

      await user.save();

      this.logger.log('OTP SENT FOR AUTH SENT');
    } catch (e) {
      this.logger.error(e.message);
    }
  }

  @OnEvent('otp-change-email-request')
  async sendOtpChangeEmailRequest({ userId, email }: { userId: string; email: string }) {
    try {
      const user = await this.userModel.findById(new Types.ObjectId(userId));

      if (!user) {
        this.logger.error('USER NOT FOUND');

        return;
      }

      const otpCode = generateOTP(6);

      user.otpCode = otpCode;
      user.otpCodeExpiredAt = DateTime.now().plus({ minutes: 5 }).toUTC().toJSDate();
      user.otpAttempts = 0;

      await user.save();

      await this.resendProvider.sendTemplateEmail({
        type: emailType.CODE_VERIFICATION,
        email: email,
        subject: 'Verification code for email change',
        param: {
          code: otpCode,
        },
      });

      this.logger.log('OTP SENT FOR CHANGE EMAIL');
    } catch (e) {
      this.logger.error(e.message);
    }
  }

  @OnEvent('otp-new-email-request')
  async sendOtpNewEmailRequest({ userId, email }: { userId: string; email: string }) {
    try {
      const user = await this.userModel.findById(new Types.ObjectId(userId));

      if (!user) {
        this.logger.error('USER NOT FOUND');

        return;
      }

      const otpCode = generateOTP(6);

      user.pendingEmail = email;
      user.otpCode = otpCode;
      user.otpCodeExpiredAt = DateTime.now().plus({ minutes: 10 }).toUTC().toJSDate();
      user.otpAttempts = 0;

      await user.save();

      await this.resendProvider.sendTemplateEmail({
        type: emailType.CODE_VERIFICATION,
        email: email,
        subject: 'Verification code for email change',
        param: {
          code: otpCode,
        },
      });

      this.logger.log('OTP SENT FOR CHANGE EMAIL');
    } catch (e) {
      this.logger.error(e.message);
    }
  }
}
