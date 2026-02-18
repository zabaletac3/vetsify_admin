import { Types } from 'mongoose';

import { IApp, IPermission } from './permissions-populate.interface';

export interface IPositionPopulate {
  name: string;
  description: string;
  companyId: Types.ObjectId;
  departmentId: Types.ObjectId;
  permissions: IPermission[];
  apps?: IApp[] | Types.ObjectId[];
}
