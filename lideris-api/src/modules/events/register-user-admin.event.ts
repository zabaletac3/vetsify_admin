import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { emailType, ResendProvider } from '@shared/providers/resend.provider';
import { User, UserDocument } from '@shared/schemas/user.schema';
import { hashPassword } from '@shared/utils/hash-password.util';
import { Model } from 'mongoose';
import constants from 'src/constants';

@Injectable()
export class RegisterUserAdminEvent {
  private logger = new Logger(RegisterUserAdminEvent.name);

  constructor(
    private readonly resendProvider: ResendProvider,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  @OnEvent('user.admin.created')
  async sendActivationMail(userId: string) {
    console.log({ EVENT: 'send-activation-mail' });
    try {
      const user = await this.userModel.findById(userId);

      if (!user) {
        this.logger.error('User not found');

        return;
      }

      const password = this.generateSecurePassword();

      const hashedPassword = await hashPassword(password);

      const userUpdated = await this.userModel.findByIdAndUpdate(
        userId,
        {
          password: hashedPassword,
        },
        { new: true },
      );

      await this.resendProvider.sendTemplateEmail({
        type: emailType.ACCOUNT_ACTIVATION_REQUEST,
        email: userUpdated?.email,
        subject: 'Activación de cuenta en Lideris',
        param: {
          activation_link: `${constants.INDEX_LIDERIS_URL}`,
          temp_password: password,
        },
      });

      this.logger.log('Activation mail sent');
    } catch (e) {
      this.logger.error(e.message);
    }
  }

  generateSecurePassword(): string {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '@#$%&*-_=+.';
    const allChars = upper + lower + numbers + symbols;

    const getRandom = (str: string) => str[Math.floor(Math.random() * str.length)];

    // Ensure 1 character of each type
    let password = [getRandom(upper), getRandom(lower), getRandom(numbers), getRandom(symbols)];

    // Fill up to 10 characters
    for (let i = password.length; i < 10; i++) {
      password.push(getRandom(allChars));
    }

    // Shuffle randomly
    password = this.shuffleArray(password);

    return password.join('');
  }

  private shuffleArray(array: string[]): string[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
  }
}
