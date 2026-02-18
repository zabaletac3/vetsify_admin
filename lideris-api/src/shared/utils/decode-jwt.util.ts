import { verify, TokenExpiredError } from 'jsonwebtoken';
import { UnauthorizedException } from '@nestjs/common';

import { IUserDataJWT } from '../interfaces/decodeJWT.interface';
import constants from '../../constants';

export const decodeJWTToken = (token: string): IUserDataJWT => {
  if (!constants.JWT_SECRET) {
    throw new UnauthorizedException('JWT CONFIG NOT FOUND');
  }

  try {
    const decoded = verify(token, constants.JWT_SECRET) as IUserDataJWT;

    return decoded;
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      throw new UnauthorizedException('TOKEN_EXPIRED');
    }
    throw new UnauthorizedException('TOKEN_INVALID');
  }
};
