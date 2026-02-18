import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { PermissionAction } from '@shared/enum/permission.enum';
import { Company, CompanyDocument } from '@shared/schemas/company.schema';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';
import { PermissionDocument, Permission } from '@shared/schemas/permission.schema';
import { Model } from 'mongoose';

@Injectable()
export class EventParent {
  private readonly logger = new Logger(EventParent.name);

  constructor(
    @InjectModel(Parents.name) private parentModel: Model<ParentsDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(Permission.name) private permissionModel: Model<PermissionDocument>,
  ) {}

  @OnEvent('parent.created')
  async createPermissionsForParent(parentId: string) {
    try {
      const parent = await this.parentModel.findById(parentId, { _id: 1, name: 1 });

      if (!parent) {
        this.logger.error(`Parent not found with id: ${parentId}`);

        return;
      }

      const companies = await this.companyModel.find({}, { _id: 1 });
      const newPermissions = [];

      const existingPermissions = await this.permissionModel
        .find({ parentId: parent._id }, { companyId: 1, action: 1 })
        .lean();

      const existingKeys = new Set(existingPermissions.map((p) => `${p.companyId}_${p.action}`));

      for (const company of companies) {
        for (const action of Object.values(PermissionAction)) {
          const key = `${company._id}_${action}`;

          if (!existingKeys.has(key)) {
            newPermissions.push({
              companyId: company._id,
              parentId: parent._id,
              action: action,
              description: `Permission to ${action} ${parent.name}`,
              createdAt: new Date(),
            });
          }
        }
      }

      this.logger.log(`📝 Found ${newPermissions.length} new permissions to create`);

      if (newPermissions.length > 0) {
        await this.permissionModel.insertMany(newPermissions, {
          ordered: false, // Continue even if there are errors
        });

        this.logger.log(`✅ Created ${newPermissions.length} new permissions`);
      }
    } catch (error) {
      this.logger.error('Error creating permissions for parent', error);
    }
  }
}
