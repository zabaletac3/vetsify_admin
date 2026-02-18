import { SetMetadata } from '@nestjs/common';
import { PermissionAction } from '@shared/enum/permission.enum';

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (resource: string, action: PermissionAction) =>
  SetMetadata(PERMISSIONS_KEY, { resource, action });
