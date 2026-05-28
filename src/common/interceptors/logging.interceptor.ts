import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { LoggerService } from '../../modules/logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly loggerService: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();
    const startTime = Date.now();

    // Extract request metadata
    const method: string = request.method || 'UNKNOWN';
    const url: string = request.url || '/';
    const ipAddress: string =
      request.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket?.remoteAddress ||
      'unknown';
    const userAgent: string = request.headers?.['user-agent'] || '';

    // Extract authenticated user info if available
    const user = (request as any).user;
    const userId: string | undefined = user?.id;

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        const statusCode: number = response.statusCode || 200;

        void this.loggerService.logRequest(method, url, statusCode, duration, {
          userId,
          ipAddress,
          userAgent });
      }),
      catchError((err) => {
        const duration = Date.now() - startTime;
        const statusCode: number = err.status || err.statusCode || 500;

        void this.loggerService.logRequest(method, url, statusCode, duration, {
          userId,
          ipAddress,
          userAgent,
          metadata: { errorMessage: err.message } });

        return throwError(() => err);
      }),
    );
  }
}
