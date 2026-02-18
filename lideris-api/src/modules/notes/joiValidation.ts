import * as Joi from 'joi';
export const CreateNoteSchema = Joi.object({
  note: Joi.string().required(),
});

export const UpdateNoteSchema = Joi.object({
  note: Joi.string().optional(),
});
