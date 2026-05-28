import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AuditAction } from '@prisma/client';
import { paginate } from '../../common/dto/pagination.dto';
import { QueryAuditDto } from './dto/query-audit.dto';

export interface AuditLogParams {
  userId?: string;
  action: AuditAction;
  module: string;
  entityId?: string;
  entityType?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Create audit entry (programmatic) ───────
  async log(params: AuditLogParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({ data: params });
    } catch {
      // swallow — audit should never break the main flow
    }
  }

  // ─── List audit logs ──────────────────────────
  async findAll(filters: QueryAuditDto) {
    const {
      page = 1,
      limit = 20,
      action,
      module,
      userId,
      entityType,
      entityId,
      from,
      to } = filters;

    const skip = (page - 1) * limit;

    const where: any = {
      ...(action && { action }),
      ...(module && { module: { contains: module, mode: 'insensitive' } }),
      ...(userId && { userId }),
      ...(entityType && { entityType }),
      ...(entityId && { entityId }),
      ...((from || to) && {
        createdAt: {
          ...(from && { gte: new Date(from) }),
          ...(to && { lte: new Date(to) }) } }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true } } } }),
      this.prisma.auditLog.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  // ─── Get single audit entry ───────────────────
  async findOne(id: string) {
    const log = await this.prisma.auditLog.findFirst({
      where: { id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } } } });
    if (!log) throw new NotFoundException('Audit log not found');
    return log;
  }

  // ─── Stats (per module action breakdown) ─────
  async getStats() {
    const [total, byAction, byModule] = await Promise.all([
      this.prisma.auditLog.count({ where: {} }),
      this.prisma.auditLog.groupBy({
        by: ['action'],
        where: {},
        _count: { _all: true } }),
      this.prisma.auditLog.groupBy({
        by: ['module'],
        where: {},
        _count: { module: true },
        orderBy: { _count: { module: 'desc' } },
        take: 10 }),
    ]);

    return {
      total,
      byAction: byAction.map((r) => ({ action: r.action, count: r._count._all })),
      topModules: byModule.map((r) => ({ module: r.module, count: r._count.module })) };
  }
}
