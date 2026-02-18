import { NestFactory } from '@nestjs/core';
import * as compression from 'compression';
import { Logger, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from '@shared/filters/exception-filter.filter';

import { AppModule } from './app.module';
import constants from './constants';

const logger = new Logger('MAIN');

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // APP GLOBAL CONFIGS
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
  });
  app.use(compression());
  app.useGlobalFilters(new HttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('Lideris API')
    .setDescription('The Lideris API desceription')
    .addBearerAuth()
    .setVersion('0.1')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('/docs', app, document, {
    swaggerOptions: {
      operationsSorter: (a, b) => {
        const order: Record<string, number> = {
          post: 1,
          get: 2,
          patch: 3,
          delete: 4,
        };

        const methodA = a.get('method') as keyof typeof order;
        const methodB = b.get('method') as keyof typeof order;

        return order[methodA] - order[methodB];
      },
    },
  });

  await app.listen(constants.PORT);

  logger.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
