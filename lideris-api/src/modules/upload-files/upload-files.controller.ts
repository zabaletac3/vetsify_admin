import {
  Body,
  Controller,
  HttpStatus,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UseInterceptors,
  UsePipes,
  Version,
} from '@nestjs/common';
import { ApiConsumes, ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JoiValidationPipe } from '@shared/pipes/joiValidation.pipe';
import { FileInterceptor } from '@nestjs/platform-express';

import { UploadFilesService } from './upload-files.service';
import { UploadFileDto, UploadImageDto } from './upload-files.dto';
import { uploadImageValidationSchema } from './joiValidation';

@ApiTags('Upload Files')
@ApiBearerAuth()
@Controller('upload-files')
export class UploadFilesController {
  constructor(private readonly uploadFilesService: UploadFilesService) {}

  @Version('1')
  @ApiConsumes('multipart/form-data')
  @UsePipes(new JoiValidationPipe(uploadImageValidationSchema))
  @ApiOperation({
    summary: 'Upload an image',
    description:
      'Upload an image to the server, got to schemas: UploadImageDto for check the entity type and bucket folder enum',
  })
  @ApiResponse({
    status: 200,
    description: 'The image was uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        size: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'User not found, when EntityType is User and BucketFolder is ProfilePictures',
  })
  @Post('upload-image')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @Body() body: UploadImageDto,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({
          maxSize: 50000000,
        })
        .addFileTypeValidator({
          fileType:
            'image/png|image/jpeg|image/jpg|image/gif|image/heic|image/heif|image/HEIF|image/svg',
        })
        .build({
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        }),
    )
    file: Express.Multer.File,
  ) {
    const url = await this.uploadFilesService.uploadFile(file, body);

    return { url };
  }

  @Version('1')
  @ApiConsumes('multipart/form-data')
  @UsePipes(new JoiValidationPipe(uploadImageValidationSchema))
  @ApiOperation({
    summary: 'Upload files',
    description:
      'Upload a file to the server, got to schemas: UploadFileDto for check the entity type and bucket folder enum',
  })
  @ApiResponse({
    status: 200,
    description: 'The file was uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        size: { type: 'string' },
      },
    },
  })
  @Post('upload-file')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Body() body: UploadFileDto,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({
          maxSize: 50000000,
        })
        .addFileTypeValidator({
          fileType:
            'application/pdf|application/msword|application/vnd.openxmlformats-officedocument.wordprocessingml.document|application/vnd.ms-excel|application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
        .build({
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        }),
    )
    file: Express.Multer.File,
  ) {
    const url = await this.uploadFilesService.uploadFile(file, body);

    return { url };
  }
}
