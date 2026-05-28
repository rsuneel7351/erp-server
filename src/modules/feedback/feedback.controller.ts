import {
  Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FeedbackService } from './feedback.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('feedback')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @ApiOperation({ summary: 'Submit feedback for a course/faculty (can be anonymous)' })
  submit(@Body() dto: any) {
    return this.feedbackService.submit(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all feedback (admin/faculty view) — filter by courseId, facultyId' })
  findAll(@Query() filters: PaginationDto) {
    return this.feedbackService.findAll(filters);
  }

  @Get('course/:courseId/summary')
  @ApiOperation({ summary: 'Get average rating and total responses for a course' })
  @ApiParam({ name: 'courseId' })
  getCourseSummary(@Param('courseId') courseId: string) {
    return this.feedbackService.getCourseFeedbackSummary(courseId);
  }
}
