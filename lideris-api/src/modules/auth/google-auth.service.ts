import { HttpService } from '@nestjs/axios';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { GoogleUserDto } from '@shared/dtos/auth/google-auth.dto';
import { generateJWTToken } from '@shared/utils/generate-jwt.util';
import * as jwt from 'jsonwebtoken';
import * as jwkToPem from 'jwk-to-pem';
import constants from 'src/constants';

import { UsersService } from '../users/users.service';

@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly httpService: HttpService,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Get Google public keys
   * @returns Google public keys
   */
  async getGooglePublicKeys() {
    const response = await this.httpService.axiosRef.get(
      'https://www.googleapis.com/oauth2/v3/certs',
      {
        responseType: 'json',
      },
    );

    return response?.data;
  }

  /**
   * Login with Google ID
   * @param googleUserDto Google user DTO
   * @returns User and token
   */
  async loginWithGoogleId(googleUserDto: GoogleUserDto) {
    try {
      const publicKeys = await this.getGooglePublicKeys();
      const decodedToken: any = await jwt.decode(googleUserDto.idToken, { complete: true });

      if (!decodedToken || !decodedToken.header || !decodedToken.header.kid) {
        throw new HttpException('Invalid ID token.', HttpStatus.BAD_REQUEST);
      }

      const publicKey = publicKeys.keys.find((key: any) => key?.kid === decodedToken.header.kid);

      if (!publicKey) {
        throw new HttpException('Public key not found for ID token.', HttpStatus.BAD_REQUEST);
      }

      const data = await jwt.verify(
        googleUserDto.idToken,
        jwkToPem(publicKey, { header: publicKey.alg } as any),
        {
          algorithms: ['RS256'],
          issuer: 'https://accounts.google.com',
          audience: constants.GOOGLE_CLIENT_ID,
        },
      );

      if (!data) {
        throw new HttpException('Token is not valid.', HttpStatus.BAD_REQUEST);
      }

      let user = null;

      try {
        user = await this.usersService.findUserByEmail(decodedToken.payload?.email);
      } catch (error) {
        user = null;
      }

      if (!user) {
        throw new HttpException('USER NOT FOUND', HttpStatus.NOT_FOUND);
      }

      const role: any = user.role;

      const token = generateJWTToken({
        id: user._id.toString(),
        role: role?.name,
      });

      return {
        user,
        token,
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
