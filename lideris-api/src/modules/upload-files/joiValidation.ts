import { BucketFolder, FileUploadEntityType } from '@shared/enum/upload-files.enum';
import * as Joi from 'joi';

export const uploadImageValidationSchema = Joi.object({
  entityType: Joi.string()
    .valid(...Object.values(FileUploadEntityType))
    .required(),
  entityId: Joi.string().optional(),
  bucketFolder: Joi.string()
    .valid(...Object.values(BucketFolder))
    .required(),
});
