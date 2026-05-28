import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Create and send notification ────────────
  async send(dto: {
    title: string; message: string; type?: NotificationType;
    module?: string; metadata?: any; recipientIds: string[];
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        title: dto.title,
        message: dto.message,
        type: dto.type ?? NotificationType.INFO,
        module: dto.module,
        metadata: dto.metadata,
        recipients: {
          create: dto.recipientIds.map((userId) => ({ userId })) } },
      include: { _count: { select: { recipients: true } } } });
    return notification;
  }

  // ─── My notifications (for current user) ─────
  async getMyNotifications(userId: string, filters: PaginationDto & { unreadOnly?: boolean }) {
    const { page = 1, limit = 20, unreadOnly } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      userId,
      ...(unreadOnly && { isRead: false }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.userNotification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { notification: true } }),
      this.prisma.userNotification.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  // ─── Mark as read ─────────────────────────────
  async markRead(userId: string, notificationId: string) {
    const record = await this.prisma.userNotification.findFirst({
      where: { userId, notificationId } });
    if (!record) throw new NotFoundException('Notification not found');
    return this.prisma.userNotification.update({
      where: { id: record.id },
      data: { isRead: true, readAt: new Date() } });
  }

  // ─── Mark all as read ─────────────────────────
  async markAllRead(userId: string) {
    const result = await this.prisma.userNotification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() } });
    return { updated: result.count };
  }

  // ─── Delete notification ──────────────────────
  async delete(userId: string, notificationId: string) {
    await this.prisma.userNotification.deleteMany({ where: { userId, notificationId } });
    return { message: 'Notification removed' };
  }

  // ─── Unread count ─────────────────────────────
  async getUnreadCount(userId: string) {
    const count = await this.prisma.userNotification.count({ where: { userId, isRead: false } });
    return { unreadCount: count };
  }
}
