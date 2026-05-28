import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { LoggerService } from './modules/logger/logger.service';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
  );

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const allowedOrigins = configService
    .get<string>('ALLOWED_ORIGINS', 'http://localhost:5173')
    .split(',');

  // CORS
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true } }),
  );

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global interceptors (order matters: response wrapper last)
  const loggerService = app.get(LoggerService);
  app.useGlobalInterceptors(
    new LoggingInterceptor(loggerService),
    new ResponseInterceptor(),
  );

  // Swagger
  const swaggerEnabled = configService.get<string>('SWAGGER_ENABLED', 'true');
  if (swaggerEnabled === 'true') {
    const config = new DocumentBuilder()
      .setTitle('GCC School ERP API')
      .setDescription('Production-grade School ERP REST API')
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
        'JWT-auth',
      )
      .addTag('auth', 'Authentication endpoints')
      .addTag('tenants', 'Tenant management')
      .addTag('users', 'User management')
      .addTag('roles', 'Role & Permission management')
      .addTag('students', 'Student management')
      .addTag('faculty', 'Faculty management')
      .addTag('attendance', 'Attendance tracking')
      .addTag('courses', 'Course management')
      .addTag('lms', 'Learning Management System')
      .addTag('examination', 'Examination & Results')
      .addTag('fees', 'Fees Management')
      .addTag('timetable', 'Timetable')
      .addTag('leave', 'Leave Management')
      .addTag('complaints', 'Complaints & Escalations')
      .addTag('notifications', 'Notifications')
      .addTag('documents', 'Document Management')
      .addTag('feedback', 'Feedback')
      .addTag('blogs', 'Blogs & Newsletter')
      .addTag('reports', 'Reports & Analytics')
      .addTag('logs', 'System Logs & Monitoring')
      .addTag('audit', 'Audit Trail')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true } });
    logger.log(`Swagger docs: http://localhost:${port}/api/docs`);
  }

  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Server running on http://localhost:${port}`);
  logger.log(`📚 API Base: http://localhost:${port}/api/v1`);
}

bootstrap();