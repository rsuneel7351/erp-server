import { Injectable, Logger, LoggerService as NestLoggerService } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { LogLevel } from '../../common/enums/log-level.enum';
import { QueryLogsDto } from './dto/query-logs.dto';
import { paginate } from '../../common/dto/pagination.dto';

export interface LogMeta {
  tenantId?: string;
  userId?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly nativeLogger = new Logger('AppLogger');

  constructor(private readonly prisma: PrismaService) {}

  // ─── NestJS LoggerService interface ──────────

  log(message: string, context?: string, meta?: LogMeta): void {
    this.nativeLogger.log(message, context);
    void this.persist(LogLevel.INFO, message, context, undefined, meta);
  }

  warn(message: string, context?: string, meta?: LogMeta): void {
    this.nativeLogger.warn(message, context);
    void this.persist(LogLevel.WARN, message, context, undefined, meta);
  }

  error(message: string, stack?: string, context?: string, meta?: LogMeta): void {
    this.nativeLogger.error(message, stack, context);
    void this.persist(LogLevel.ERROR, message, context, stack, meta);
  }

  debug(message: string, context?: string, meta?: LogMeta): void {
    this.nativeLogger.debug(message, context);
    void this.persist(LogLevel.DEBUG, message, context, undefined, meta);
  }

  fatal(message: string, stack?: string, context?: string, meta?: LogMeta): void {
    this.nativeLogger.error(`[FATAL] ${message}`, stack, context);
    void this.persist(LogLevel.FATAL, message, context, stack, meta);
  }

  verbose(message: string, context?: string): void {
    this.nativeLogger.verbose(message, context);
  }

  // ─── HTTP Request Logger ──────────────────────

  async logRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    options?: {
      tenantId?: string;
      userId?: string;
      ipAddress?: string;
      userAgent?: string;
      metadata?: Record<string, any>;
    },
  ): Promise<void> {
    const level = statusCode >= 500 ? LogLevel.ERROR : statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO;
    const message = `${method} ${url} ${statusCode} — ${duration}ms`;

    // Only print to console if not a successful health-check noise
    if (statusCode >= 400 || !url.includes('/health')) {
      this.nativeLogger.log(message, 'HTTP');
    }

    void this.persist(level, message, 'HTTP', undefined, {
      method,
      url,
      statusCode,
      duration,
      ...options });
  }

  // ─── Query Logs ───────────────────────────────

  async findAll(filters: QueryLogsDto) {
    const { page = 1, limit = 20, level, context, userId, search, from, to, statusCode } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(level && { level }),
      ...(context && { context: { contains: context, mode: 'insensitive' } }),
      ...(userId && { userId }),
      ...(statusCode !== undefined && { statusCode }),
      ...(search && { message: { contains: search, mode: 'insensitive' } }),
      ...((from || to) && {
        createdAt: {
          ...(from && { gte: new Date(from) }),
          ...(to && { lte: new Date(to) }) } }) };

    const [items, total] = await this.prisma.$transaction([
      (this.prisma as any).systemLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' } }),
      (this.prisma as any).systemLog.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    return (this.prisma as any).systemLog.findUnique({ where: { id } });
  }

  async cleanup(olderThanDays: number = 30) {
    const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    const result = await (this.prisma as any).systemLog.deleteMany({
      where: { createdAt: { lt: cutoff } } });
    return { deleted: result.count, olderThanDays };
  }

  async getStats() {
    const [total, byLevel, recentErrors] = await Promise.all([
      (this.prisma as any).systemLog.count(),
      (this.prisma as any).systemLog.groupBy({
        by: ['level'],
        _count: { _all: true } }),
      (this.prisma as any).systemLog.count({
        where: {
          level: { in: [LogLevel.ERROR, LogLevel.FATAL] },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
    ]);

    return {
      total,
      byLevel: byLevel.map((r) => ({ level: r.level, count: r._count._all })),
      errorsLast24h: recentErrors };
  }

  // ─── Private: persist to DB (fire-and-forget) ─

  private async persist(
    level: LogLevel,
    message: string,
    context?: string,
    stack?: string,
    meta?: LogMeta,
  ): Promise<void> {
    try {
      await (this.prisma as any).systemLog.create({
        data: {
          level,
          message,
          context: context ?? null,
          stack: stack ?? null,
          // tenantId removed: meta?.tenantId ?? null,
          userId: meta?.userId ?? null,
          method: meta?.method ?? null,
          url: meta?.url ?? null,
          statusCode: meta?.statusCode ?? null,
          duration: meta?.duration ?? null,
          ipAddress: meta?.ipAddress ?? null,
          userAgent: meta?.userAgent ?? null,
          metadata: meta?.metadata ?? undefined } });
    } catch {
      // silently swallow — avoid infinite log loops
    }
  }
}
