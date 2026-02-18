import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PermissionsCacheProvider } from '@shared/providers/permissions-cache.provider';

@Injectable()
export class UserEvents {
  private readonly logger = new Logger(UserEvents.name);
  constructor(private readonly permissionsCache: PermissionsCacheProvider) {}

  @OnEvent('user.company.selected.changed')
  async handleUserCompanySelectedChanged(userId: string) {
    try {
      await this.permissionsCache.invalidateUserCache(userId);

      await this.permissionsCache.invalidateUserPermissions(userId);

      this.logger.log(`Cache invalidated successfully for user ${userId}`);
    } catch (error) {
      console.error(`Error invalidating cache for user ${userId}: ${error.message}`, error.stack);
    }
  }
}
