import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateDocumentDto } from '@shared/dtos/documents/create-document.dto';
import { UpdateDocumentDto } from '@shared/dtos/documents/update-document.dto';
import { Model, Types } from 'mongoose';
import { Document } from '@shared/schemas/document.schema';
import PaginationDto from '@shared/dtos/pagination.dto';
import { paginateDataUtil } from '@shared/utils/paginate-data.util';
import { EventEmitter2 } from '@nestjs/event-emitter';
@Injectable()
export class DocumentsService {
  constructor(
    @InjectModel(Document.name)
    private documentModel: Model<Document>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create a new document
   * @param createDocumentDto - The data to create the document
   * @returns Promise containing the created document
   * @throws HttpException if there is an error creating the document
   */
  async create(createDocumentDto: CreateDocumentDto, userId: string) {
    try {
      const document = new this.documentModel(createDocumentDto);

      if (userId) {
        document.userId = new Types.ObjectId(userId);
      } else {
        throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
      }

      if (createDocumentDto.documentIds) {
        const existingDocuments = await this.documentModel.exists({
          _id: { $in: createDocumentDto.documentIds.map((id) => new Types.ObjectId(id)) },
        });

        if (!existingDocuments) {
          throw new HttpException(
            `DOCUMENTS_NOT_FOUND: ${createDocumentDto.documentIds.join(', ')}`,
            HttpStatus.NOT_FOUND,
          );
        }
      }

      if (createDocumentDto.isPinned) {
        document.isPinned = true;
        document.pinnedAt = new Date();
      }

      return await document.save();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get all documents
   * @param pagination - The pagination object
   * @returns Promise containing an array of documents
   * @throws HttpException if there is an error retrieving the documents
   */
  async findAll(pagination: PaginationDto) {
    try {
      const { skip = 0, limit = 10 } = pagination;

      const [documents, total] = await Promise.all([
        this.documentModel.find().skip(skip).limit(limit).lean(),
        this.documentModel.countDocuments(),
      ]);

      return paginateDataUtil(documents, total, pagination);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Get a document by its ID
   * @param id - The ID of the document to retrieve
   * @returns Promise containing the document
   * @throws HttpException if the document is not found or there is an error retrieving the document
   */
  async findOne(id: string) {
    try {
      return await this.documentModel.findById(id);
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Update a document by its ID
   * @param id - The ID of the document to update
   * @param updateDocumentDto - The data to update the document
   * @returns Promise containing the updated document
   * @throws HttpException if the document is not found or there is an error updating the document
   */
  async update(id: string, updateDocumentDto: UpdateDocumentDto) {
    try {
      const document = await this.documentModel.findByIdAndUpdate(
        new Types.ObjectId(id),
        updateDocumentDto,
        {
          new: true,
        },
      );

      if (!document) {
        throw new HttpException('Documento no encontrado', HttpStatus.NOT_FOUND);
      }

      if (updateDocumentDto.documentIds && updateDocumentDto.documentIds.length > 0) {
        const existingDocuments = await this.documentModel.exists({
          _id: { $in: updateDocumentDto.documentIds.map((id) => new Types.ObjectId(id)) },
        });

        if (!existingDocuments) {
          throw new HttpException(
            `DOCUMENTS_NOT_FOUND: ${updateDocumentDto.documentIds.join(', ')}`,
            HttpStatus.NOT_FOUND,
          );
        }
      }

      if (updateDocumentDto.isPinned) {
        document.isPinned = true;
        document.pinnedAt = new Date();
      }

      this.eventEmitter.emit('document-updated', document._id.toString());

      return document;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Remove a document by its ID
   * @param id - The ID of the document to remove
   * @returns Promise containing the removed document
   * @throws HttpException if the document is not found or there is an error removing the document
   */
  async remove(id: string) {
    try {
      const document = await this.documentModel.findByIdAndDelete(id);

      if (!document) {
        throw new HttpException('Documento no encontrado', HttpStatus.NOT_FOUND);
      }

      return document;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }
}
