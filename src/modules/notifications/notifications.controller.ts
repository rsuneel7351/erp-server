import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('notifications')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create and send a notification to specific users' })
  send(@Body() dto: any) {
    return this.notificationsService.send(dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'Get my notifications (with optional unreadOnly filter)' })
  getMyNotifications(@CurrentUser('id') userId: string, @Query() filters: PaginationDto) {
    return this.notificationsService.getMyNotifications(userId, filters);
  }

  @Get('my/unread-count')
  @ApiOperation({ summary: 'Get unread notification count for current user' })
  getUnreadCount(@CurrentUser('id') userId: string) {
    return this.notificationsService.getUnreadCount(userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  markRead(@CurrentUser('id') userId: string, @Param('id') notificationId: string) {
    return this.notificationsService.markRead(userId, notificationId);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all my notifications as read' })
  markAllRead(@CurrentUser('id') userId: string) {
    return this.notificationsService.markAllRead(userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dismiss/delete a notification' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  delete(@CurrentUser('id') userId: string, @Param('id') notificationId: string) {
    return this.notificationsService.delete(userId, notificationId);
  }
}
