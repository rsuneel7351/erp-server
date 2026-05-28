import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FacultyService } from './faculty.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('faculty')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('faculty')
export class FacultyController {
  constructor(private readonly facultyService: FacultyService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new faculty member (creates user account)' })
  create(@Body() dto: any) {
    return this.facultyService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List faculty with search and department filter' })
  findAll(@Query() filters: PaginationDto) {
    return this.facultyService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get faculty detail with courses and department' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.facultyService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update faculty profile' })
  @ApiParam({ name: 'id' })
  update(@Param('id') id: string, @Body() dto: any) {
    return this.facultyService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete faculty member' })
  @ApiParam({ name: 'id' })
  remove(@Param('id') id: string) {
    return this.facultyService.remove(id);
  }

  @Get(':id/courses')
  @ApiOperation({ summary: 'Get courses assigned to this faculty' })
  @ApiParam({ name: 'id' })
  getCourses(@Param('id') id: string) {
    return this.facultyService.getCourses(id);
  }

  @Post(':id/attendance')
  @ApiOperation({ summary: 'Mark faculty self attendance for a date' })
  @ApiParam({ name: 'id', description: 'Faculty ID' })
  markAttendance(@Param('id') id: string, @Body() dto: any) {
    return this.facultyService.markSelfAttendance(id, dto);
  }

  @Get(':id/attendance')
  @ApiOperation({ summary: 'Get faculty attendance history' })
  @ApiParam({ name: 'id' })
  getAttendance(@Param('id') id: string, @Query() filters: PaginationDto) {
    return this.facultyService.getAttendanceHistory(id, filters);
  }
}
