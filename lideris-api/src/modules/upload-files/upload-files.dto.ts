import { ApiProperty } from '@nestjs/swagger';
import { BucketFolder, FileUploadEntityType } from '@shared/enum/upload-files.enum';

export class UploadImageDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    required: true,
    description: 'The file to upload',
  })
  file: Express.Multer.File;

  @ApiProperty({
    type: 'string',
    required: true,
    description: 'The type of entity the file belongs to',
    enum: FileUploadEntityType,
    example: FileUploadEntityType.User,
  })
  entityType: FileUploadEntityType;

  @ApiProperty({
    type: String,
    required: true,
    description: 'The id of the entity the file belongs to',
    example: '921837297832398730',
  })
  entityId: string;

  @ApiProperty({
    type: 'string',
    enum: BucketFolder,
    required: true,
    description: 'The folder in the bucket the file belongs to',
    example: BucketFolder.ProfilePictures,
  })
  bucketFolder: BucketFolder;
}

export class UploadFileDto extends UploadImageDto {}
