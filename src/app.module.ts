import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import appConfig from './config/app.config';
import { validate } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { LoggerModule } from './modules/logger/logger.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { StudentsModule } from './modules/students/students.module';
import { FacultyModule } from './modules/faculty/faculty.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { CoursesModule } from './modules/courses/courses.module';
import { LmsModule } from './modules/lms/lms.module';
import { ExaminationModule } from './modules/examination/examination.module';
import { FeesModule } from './modules/fees/fees.module';
import { TimetableModule } from './modules/timetable/timetable.module';
import { LeaveModule } from './modules/leave/leave.module';
import { ComplaintsModule } from './modules/complaints/complaints.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { BlogsModule } from './modules/blogs/blogs.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditModule } from './modules/audit/audit.module';
import { MailModule } from './modules/mail/mail.module';

@Module({
  imports: [
    // Config
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
      validate,
      envFilePath: '.env' }),

    // BullMQ / Redis
    BullModule.forRootAsync({
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined } }) }),

    // Database
    DatabaseModule,

    // Logger (Global — must come before feature modules)
    LoggerModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    RolesModule,
    StudentsModule,
    FacultyModule,
    AttendanceModule,
    CoursesModule,
    LmsModule,
    ExaminationModule,
    FeesModule,
    TimetableModule,
    LeaveModule,
    ComplaintsModule,
    NotificationsModule,
    DocumentsModule,
    FeedbackModule,
    BlogsModule,
    ReportsModule,
    AuditModule,
    MailModule,
  ] })
export class AppModule {}
