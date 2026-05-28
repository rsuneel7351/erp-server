import {
  Controller, Get, Post, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { TimetableService } from './timetable.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('timetable')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('timetable')
export class TimetableController {
  constructor(private readonly timetableService: TimetableService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new timetable for a batch/semester' })
  create(@Body() dto: any) {
    return this.timetableService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all active timetables for tenant' })
  findAll() {
    return this.timetableService.findAll();
  }

  @Post(':id/slots')
  @ApiOperation({ summary: 'Add a slot to a timetable (course, day, time, room)' })
  @ApiParam({ name: 'id', description: 'Timetable ID' })
  addSlot(@Param('id') id: string, @Body() dto: any) {
    return this.timetableService.addSlot(id, dto);
  }

  @Get(':id/slots')
  @ApiOperation({ summary: 'Get all slots for a timetable' })
  @ApiParam({ name: 'id' })
  getSlots(@Param('id') id: string) {
    return this.timetableService.getSlots(id);
  }

  @Get('batch/:batchId')
  @ApiOperation({ summary: 'Get the active timetable for a batch' })
  @ApiParam({ name: 'batchId' })
  getBatchTimetable(@Param('batchId') batchId: string) {
    return this.timetableService.getBatchTimetable(batchId);
  }

  @Get('faculty/:facultyId')
  @ApiOperation({ summary: 'Get weekly schedule for a faculty member' })
  @ApiParam({ name: 'facultyId' })
  getFacultySchedule(@Param('facultyId') facultyId: string) {
    return this.timetableService.getFacultySchedule(facultyId);
  }

  @Delete('slots/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a timetable slot' })
  @ApiParam({ name: 'id', description: 'Slot ID' })
  deleteSlot(@Param('id') id: string) {
    return this.timetableService.deleteSlot(id);
  }
}
