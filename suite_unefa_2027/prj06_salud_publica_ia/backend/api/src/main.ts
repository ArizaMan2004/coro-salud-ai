import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { RequestIdInterceptor } from './request-id.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const allowedOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:4200,http://localhost:3001')
    .split(',').map(origin => origin.trim()).filter(Boolean);

  app.setGlobalPrefix('api');
  app.enableCors({ origin: allowedOrigins, credentials: false, methods: ['GET', 'POST', 'OPTIONS'] });
  app.enableShutdownHooks();
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.use((request: any, response: any, next: any) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=()');
    if (process.env.NODE_ENV === 'production') response.setHeader('Strict-Transport-Security', 'max-age=63072000');
    next();
  });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  app.useGlobalInterceptors(new RequestIdInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // dist/main.js -> backend/api/dist; los estáticos viven en backend/public
  const publicDirectory = join(__dirname, '..', '..', 'public');
  const frontendDirectory = existsSync(join(publicDirectory, 'browser', 'index.html'))
    ? join(publicDirectory, 'browser')
    : publicDirectory;
  if (existsSync(join(frontendDirectory, 'index.html'))) {
    app.useStaticAssets(frontendDirectory, { index: false, maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0 });
    app.use((request: any, response: any, next: any) => {
      if (request.method !== 'GET' || request.path.startsWith('/api') || !request.accepts('html')) return next();
      response.sendFile(join(frontendDirectory, 'index.html'), (error: unknown) => { if (error) next(error); });
    });
  }

  const port = Number(process.env.API_PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
  console.info(`Coro Salud API escuchando en http://localhost:${port}/api`);
}

void bootstrap();
