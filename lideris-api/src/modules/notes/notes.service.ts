import { HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateNoteDto } from '@shared/dtos/notes/create-note.dto';
import { Notes } from '@shared/schemas/notes.schema';
import { Model, Types } from 'mongoose';

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Notes.name)
    private notesModel: Model<Notes>,
  ) {}

  /**
   * Creates a new note
   * @param createNoteDto - The note data to create
   * @param user - The user data
   * @returns The created note
   */
  async create(createNoteDto: CreateNoteDto, user: string): Promise<Notes> {
    try {
      const createdNote = new this.notesModel(createNoteDto);

      if (user) {
        createdNote.createdBy = new Types.ObjectId(user);
      } else {
        throw new HttpException('User token not found', HttpStatus.UNAUTHORIZED);
      }

      return createdNote.save();
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Finds a note by its ID
   * @param id - The ID of the note to find
   * @returns The found note
   */
  async findById(id: string): Promise<Notes> {
    try {
      const note = await this.notesModel.findById(id);

      if (!note) {
        throw new NotFoundException('Note not found');
      }

      return note;
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Updates a note
   * @param id - The ID of the note to update
   * @param updateNoteDto - The note data to update
   * @param user - The user data
   * @returns The updated note
   */
  async update(id: string, updateNoteDto: CreateNoteDto, user: string): Promise<Notes> {
    try {
      const note = await this.findById(id);

      if (note.createdBy.toString() !== user) {
        throw new HttpException('You are not authorized to update this note', HttpStatus.FORBIDDEN);
      }
      const updatedNote = await this.notesModel.findByIdAndUpdate(id, updateNoteDto, { new: true });

      return updatedNote;
    } catch (e) {
      throw new HttpException(e, HttpStatus.BAD_REQUEST);
    }
  }

  /**
   * Deletes a note
   * @param id - The ID of the note to delete
   * @param user - The user data
   * @returns The deleted note
   */
  async delete(id: string, user: string): Promise<Notes> {
    try {
      const note = await this.findById(id);

      if (note.createdBy.toString() !== user) {
        throw new HttpException('You are not authorized to delete this note', HttpStatus.FORBIDDEN);
      }

      return this.notesModel.findByIdAndUpdate(id, { deletedAt: new Date() });
    } catch (error) {
      throw new HttpException(error, HttpStatus.BAD_REQUEST);
    }
  }
}
