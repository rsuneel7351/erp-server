import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ReportsService } from './reports.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('reports')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('attendance')
  @ApiOperation({ summary: 'Attendance summary report — by status, course, date range' })
  @ApiQuery({ name: 'courseId', required: false })
  @ApiQuery({ name: 'fromDate', required: false })
  @ApiQuery({ name: 'toDate', required: false })
  getAttendanceReport(
    @Query('courseId') courseId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.reportsService.getAttendanceReport({ courseId, fromDate, toDate });
  }

  @Get('fees')
  @ApiOperation({ summary: 'Fees collection report — by status, total collected' })
  getFeesReport() {
    return this.reportsService.getFeesReport();
  }

  @Get('students')
  @ApiOperation({ summary: 'Student statistics — by status, year, department' })
  getStudentReport() {
    return this.reportsService.getStudentReport();
  }

  @Get('examination')
  @ApiOperation({ summary: 'Examination performance report — average marks, by type' })
  @ApiQuery({ name: 'courseId', required: false })
  getExaminationReport(
    @Query('courseId') courseId?: string,
  ) {
    return this.reportsService.getExaminationReport({ courseId });
  }

  @Get('faculty')
  @ApiOperation({ summary: 'Faculty statistics — by department, active/inactive count' })
  getFacultyReport() {
    return this.reportsService.getFacultyReport();
  }
}
