import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '@shared/schemas/user.schema';
import { Model } from 'mongoose';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import constants from 'src/constants';
import { BucketFolder, FileUploadEntityType } from '@shared/enum/upload-files.enum';

import { UploadImageDto } from './upload-files.dto';

@Injectable()
export class UploadFilesService {
  private s3: S3Client;

  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {
    this.s3 = new S3Client({
      credentials: {
        accessKeyId: constants.AWS_ACCESS_KEY_ID,
        secretAccessKey: constants.AWS_SECRET_ACCESS_KEY,
      },
      region: constants.AWS_REGION,
    });
  }

  /**
   * Uploads an image to the S3 bucket and updates the user's profile picture
   * @param file - The image file to upload
   * @param uploadImageDto - The DTO containing the upload details
   * @returns An object containing the URL and size of the uploaded image
   * @throws HttpException if the user is not found or the image upload fails
   */
  async uploadFile(
    file: Express.Multer.File,
    uploadImageDto: UploadImageDto,
  ): Promise<{ url: string; size: string }> {
    try {
      if (this.isUserProfilePicture(uploadImageDto)) {
        const userExists = await this.userModel.exists({ _id: uploadImageDto.entityId });

        if (!userExists) {
          throw new HttpException('User not found', HttpStatus.NOT_FOUND);
        }
      }

      const serializedOriginalName = file.originalname.replace(/ /g, '-');

      const key = `${uploadImageDto.entityType}/${uploadImageDto.entityId}/${uploadImageDto.bucketFolder}/${Date.now().toString()}-${serializedOriginalName}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: constants.AWS_BUCKET_NAME,
          Key: key,
          Body: file.buffer,
        }),
      );

      const url = `https://${constants.AWS_BUCKET_NAME}.s3.${constants.AWS_REGION}.amazonaws.com/${key}`;

      return {
        url: url,
        size: this.formatFileSize(Number(file.size)),
      };
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));

    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  }

  private isUserProfilePicture(dto: UploadImageDto): boolean {
    return (
      dto.entityType === FileUploadEntityType.User &&
      dto.bucketFolder === BucketFolder.ProfilePictures
    );
  }

  async uploadGeneratedFile(
    buffer: Buffer,
    fileName: string,
    entityType: string,
    entityId: string,
    bucketFolder: string,
  ): Promise<string> {
    try {
      const key = `${entityType}/${entityId}/${bucketFolder}/${Date.now()}-${fileName}`;

      await this.s3.send(
        new PutObjectCommand({
          Bucket: constants.AWS_BUCKET_NAME,
          Key: key,
          Body: buffer,
          ContentType: 'text/plain', // importante para txt
        }),
      );

      return `https://${constants.AWS_BUCKET_NAME}.s3.${constants.AWS_REGION}.amazonaws.com/${key}`;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
