// LIBRARIES
import { config } from 'dotenv';

// Dot env config
config({});

export default {
  MONGO_STRING_CONNECTION: process.env.MONGO_STRING_CONNECTION,
  MONGO_DB_NAME: process.env.MONGO_DB_NAME,
  MONGO_DB_NAME_MAIN: process.env.MONGO_DB_NAME_MAIN,
  PORT: process.env.PORT,
  JWT_SECRET: process.env.JWT_SECRET,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  TAX_RATE: process.env.TAX_RATE,

  // OPENAI
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  INDEX_LIDERIS_URL: process.env.INDEX_LIDERIS_URL,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,

  // AWS
  AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
  AWS_REGION: process.env.AWS_REGION,
  AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME,

  // REDIS
  REDIS_HOST_NAME: process.env.REDIS_HOST_NAME,
  REDIS_PORT: process.env.REDIS_PORT,
  OPEN_ROUTER_API_KEY: process.env.OPEN_ROUTER_API_KEY,
};
