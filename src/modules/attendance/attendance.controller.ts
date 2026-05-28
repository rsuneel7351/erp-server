import {
  Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto, FilterAttendanceDto, UpdateAttendanceRecordDto } from './dto/attendance.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('attendance')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @Roles('Super Admin', 'Admin', 'Faculty')
  @ApiOperation({ summary: 'Mark attendance for a class (bulk)' })
  mark(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateAttendanceDto,
  ) {
    return this.attendanceService.markAttendance(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get attendance records with filters' })
  findAll(@Query() filters: FilterAttendanceDto) {
    return this.attendanceService.findAll(filters);
  }

  @Get('student/:studentId/summary')
  @ApiOperation({ summary: 'Get overall attendance summary for a student' })
  @ApiQuery({ name: 'courseId', required: false })
  getStudentSummary(
    @Param('studentId') studentId: string,
    @Query('courseId') courseId?: string,
  ) {
    return this.attendanceService.getStudentAttendanceSummary(studentId, courseId);
  }

  @Get('student/:studentId/subject-wise')
  @ApiOperation({ summary: 'Get subject-wise attendance for a student' })
  getSubjectWise(
    @Param('studentId') studentId: string,
  ) {
    return this.attendanceService.getSubjectWiseAttendance(studentId);
  }

  @Get('course/:courseId/date/:date')
  @Roles('Super Admin', 'Admin', 'Faculty')
  @ApiOperation({ summary: 'Get attendance for a course on a specific date' })
  getByDateAndCourse(
    @Param('courseId') courseId: string,
    @Param('date') date: string,
  ) {
    return this.attendanceService.getByDateAndCourse(courseId, date);
  }

  @Patch('record/:recordId')
  @Roles('Super Admin', 'Admin', 'Faculty')
  @ApiOperation({ summary: 'Update a single attendance record' })
  updateRecord(@Param('recordId') recordId: string, @Body() dto: UpdateAttendanceRecordDto) {
    return this.attendanceService.updateRecord(recordId, dto);
  }
}
