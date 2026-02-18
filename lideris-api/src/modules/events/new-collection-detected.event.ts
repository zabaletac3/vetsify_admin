import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/mongoose';
import { ModulePermission } from '@shared/schemas/module-permission.schema';
import { Model } from 'mongoose';

@Injectable()
export class NewCollectionDetectedEvent {
  private readonly logger = new Logger(NewCollectionDetectedEvent.name);

  constructor(
    @InjectModel(ModulePermission.name)
    private readonly modulePermissionModel: Model<ModulePermission>,
  ) {}

  @OnEvent('collection.detected')
  async run(collectionName: string) {
    if (!collectionName) {
      return;
    }

    const keyFormatted = `${collectionName.toString().replace(/_/g, '-')}-module`;

    this.logger.log(`📦 Nueva colección detectada en el evento: `, {
      collectionName,
      typeofCollectionName: typeof collectionName,
      keyFormatted,
    });

    try {
      const existingModulePermission = await this.modulePermissionModel.findOne({
        key: `${keyFormatted}`,
      });

      if (existingModulePermission) {
        return;
      }

      const modulePermission = new this.modulePermissionModel({
        key: `${keyFormatted}`,
      });

      await modulePermission.save();

      this.logger.log(`📦 Módulo de permisos creado: ${keyFormatted}`);
    } catch (error) {
      this.logger.error('Error al crear el módulo de permisos', error);
    }
  }
}
