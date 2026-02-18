import mongoose from 'mongoose';

export function getSchemaFields<T>(schema: mongoose.Model<T>): string[] {
  return Object.keys(schema.schema.paths);
}
