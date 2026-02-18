import { Types } from 'mongoose';

export interface IApp {
  _id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

export interface IParent {
  _id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
  app: IApp | Types.ObjectId;
}

export interface ICompany {
  _id: string;
  name: string;
}

export interface IPermission {
  _id: string;
  companyId: ICompany | Types.ObjectId;
  action: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
  parentId: IParent | Types.ObjectId;
}

export interface IPermissionGroup {
  permissionId: string;
  companyId: string;
  descriptionPermission: string;
  action: string;
  status: boolean;
  isException: boolean;
}

export interface IParentGroup {
  parentId: string;
  nameParent: string;
  permissions: IPermissionGroup[];
}

export interface IAppGroup {
  companyId: string;
  appId: string;
  nameApp: string;
  descriptionApp: string;
  parents: IParentGroup[];
}

export interface IPositionParentGroup {
  positionId: string;
  namePosition: string;
  descriptionPosition: string;
  parentGroup: IParentGroup[];
}

export interface IAppPositionGroup {
  companyId: string;
  appId: string;
  nameApp: string;
  descriptionApp: string;
  positions: IPositionParentGroup[];
  positionCount?: number;
}

export interface IAppInPositionGroup {
  appId: string;
  nameApp: string;
  descriptionApp: string;
  countExceptions: number;
  parents: IParentGroup[];
}

export interface IPositionWithAppsGroup {
  positionId: string;
  namePosition: string;
  descriptionPosition: string;
  apps: IAppInPositionGroup[];
}

export interface IUserWithPermissions {
  _id: string;
  name: string;
  email: string;
  positionId: string;
  namePosition: string;
  descriptionPosition: string;
  permissions: IAppInPositionGroup[];
}
