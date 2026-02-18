import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Notes, NotesSchema } from '@shared/schemas/notes.schema';

import { UsersModule } from '../users/users.module';

import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Notes.name, schema: NotesSchema }]), UsersModule],
  controllers: [NotesController],
  providers: [NotesService],
  exports: [NotesService],
})
export class NotesModule {}
