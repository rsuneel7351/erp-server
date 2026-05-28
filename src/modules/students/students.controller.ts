import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { StudentsService } from './students.service';
import { CreateStudentDto, UpdateStudentDto } from './dto/student.dto';
import { FilterStudentsDto } from './dto/filter-students.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('students')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Create a new student' })
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Get()
  @Roles('Super Admin', 'Admin', 'Faculty')
  @ApiOperation({ summary: 'Get all students with filters and pagination' })
  findAll(@Query() filters: FilterStudentsDto) {
    return this.studentsService.findAll(filters);
  }

  @Get('stats')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Get student dashboard statistics' })
  getStats() {
    return this.studentsService.getDashboardStats();
  }

  @Get('enrollment/:enrollmentNumber')
  @ApiOperation({ summary: 'Find student by enrollment number' })
  findByEnrollment(
    @Param('enrollmentNumber') enrollmentNumber: string,
  ) {
    return this.studentsService.findByEnrollment(enrollmentNumber);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get student by ID (full profile)' })
  findOne(@Param('id') id: string) {
    return this.studentsService.findOne(id);
  }

  @Patch(':id')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Update student profile' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Delete a student' })
  remove(@Param('id') id: string) {
    return this.studentsService.remove(id);
  }
}
