import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { PermissionAction } from '@shared/enum/permission.enum';
import { Permission, PermissionDocument } from '@shared/schemas/permission.schema';
import { Parents, ParentsDocument } from '@shared/schemas/parents.schema';

import { CompaniesService } from '../companies/companies.service';
import { RolesAndPermissionsService } from '../roles-and-permissions/roles-and-permissions.service';

@Injectable()
export class CreateCompanyPermissionsService {
  private readonly logger = new Logger(CreateCompanyPermissionsService.name);

  constructor(
    private readonly companyService: CompaniesService,
    private readonly permissionService: RolesAndPermissionsService,
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Permission.name) private readonly permissionModel: Model<PermissionDocument>,
    @InjectModel(Parents.name) private readonly parentsModel: Model<ParentsDocument>,
  ) {}

  @OnEvent('company.created')
  async createCompanyPermissions(companyId: string) {
    const session = await this.connection.startSession();

    session.startTransaction();

    try {
      // const parents = await this.parentsModel.find({});
      // console.log('PARENTS ->', parents);
      // for (const parent of parents) {
      //   const permissions = await this.permissionModel
      //     .find(
      //       {
      //         companyId,
      //         parentId: parent._id,
      //       },
      //       { _id: 1, parentId: 1 },
      //     )
      //     .populate({
      //       path: 'parentId',
      //       model: Parents.name,
      //       select: '_id name',
      //     });
      //   // Dame un array de ids por cada parent
      //   const idsPermissionsSPurchaseRequest = permissions.map((p) => p._id.toString());
      //   console.log(`IDS PERMISSIONS PURCHASE ${parent.name} ->`, idsPermissionsSPurchaseRequest);
      //   // console.log('PERMISSIONS ->', permissions);
      // }
      // const permissions: PermissionDocument[] = [];
      // for (const parent of parents) {
      //   for (const action of Object.values(PermissionAction)) {
      //     const permission = new this.permissionModel({
      //       companyId,
      //       parentId: parent._id,
      //       action,
      //       description: `Permission to ${action} ${parent.name}`,
      //     });
      //     permissions.push(permission);
      //     console.log('PERMISSION ->', permission);
      //   }
      // }
      // console.log('PERMISSIONS ->', permissions);
      // await this.permissionModel.insertMany(permissions);
      // const company = await this.companyService.findCompanyById(companyId);
      // const collections = await this.connection.db.listCollections().toArray();
      // for (const collection of collections) {
      //   let resource = collection.name.replace(/_/g, '-');
      //   if (/[A-Z]/.test(collection.name)) {
      //     resource = resource.replace(/([A-Z])/g, '-$1').toLowerCase();
      //   }
      //   for (const action of Object.values(PermissionAction)) {
      //     const permission = new this.permissionModel({
      //       resource,
      //       action,
      //       companyId: company._id,
      //       description: `Permission to ${action} ${resource}`,
      //     });
      //     await permission.save({ session });
      //   }
      // }
      // await session.commitTransaction();
    } catch (e) {
      await session.abortTransaction();
      this.logger.error(e);
    } finally {
      session.endSession();
    }
  }

  @OnEvent('company.deleted')
  async deleteCompanyPermissions(companyId: string) {
    await this.permissionService.deletePermissionsByCompanyId(companyId);
    this.logger.log('Permissions deleted');
  }
}
