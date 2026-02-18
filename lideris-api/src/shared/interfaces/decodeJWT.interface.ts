export interface IUserDataJWT {
  //User id is _id
  _id?: string;
  sub?: string;
  id?: string;
  iat?: number;
  exp?: number;
  role?: string;
}
