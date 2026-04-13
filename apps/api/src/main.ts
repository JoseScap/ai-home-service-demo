import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConstantsService } from './constants/constants.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const constants = app.get(ConstantsService);

  app.enableCors({
    origin: constants.corsOrigins,
    credentials: true,
  });
  await app.listen(constants.port);
}
bootstrap();
