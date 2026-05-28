import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiBody } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CoursesService } from './courses.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import {
  IsString, IsOptional, IsInt, IsArray, IsEnum, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CourseStatus } from '@prisma/client';
import { Type } from 'class-transformer';

class CreateCourseDto {
  @ApiProperty() @IsString() code: string;
  @ApiProperty() @IsString() name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() departmentId?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() credits?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() semester?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() year?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() syllabus?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() objectives?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() outcomes?: string;
  @ApiPropertyOptional({ enum: CourseStatus }) @IsOptional() @IsEnum(CourseStatus) status?: CourseStatus;
}

class AddModuleDto {
  @ApiProperty() @IsString() title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @Type(() => Number) @IsInt() order: number;
}

class EnrollStudentsDto {
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) studentIds: string[];
}

class AssignFacultyDto {
  @ApiProperty() @IsString() facultyId: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() semester?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() academicYear?: string;
}

@ApiTags('courses')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new course' })
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List courses with search and filters' })
  findAll(@Query() filters: PaginationDto) {
    return this.coursesService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course details with modules and faculty' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update course' })
  @ApiParam({ name: 'id' })
  update(
    @Param('id') id: string,
    @Body() dto: CreateCourseDto,
  ) {
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete course' })
  @ApiParam({ name: 'id' })
  remove(@Param('id') id: string) {
    return this.coursesService.remove(id);
  }

  @Post(':id/modules')
  @ApiOperation({ summary: 'Add a module to course' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  addModule(@Param('id') courseId: string, @Body() dto: AddModuleDto) {
    return this.coursesService.addModule(courseId, dto);
  }

  @Get(':id/modules')
  @ApiOperation({ summary: 'Get all modules for a course' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  getModules(@Param('id') courseId: string) {
    return this.coursesService.getModules(courseId);
  }

  @Post(':id/enroll')
  @ApiOperation({ summary: 'Enroll students into a course' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  enroll(@Param('id') courseId: string, @Body() dto: EnrollStudentsDto) {
    return this.coursesService.enroll(courseId, dto.studentIds);
  }

  @Get(':id/enrollments')
  @ApiOperation({ summary: 'List enrolled students for a course' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  getEnrollments(
    @Param('id') courseId: string,
    @Query() filters: PaginationDto,
  ) {
    return this.coursesService.getEnrollments(courseId, filters);
  }

  @Post(':id/faculty')
  @ApiOperation({ summary: 'Assign faculty to course' })
  @ApiParam({ name: 'id', description: 'Course ID' })
  assignFaculty(@Param('id') courseId: string, @Body() dto: AssignFacultyDto) {
    return this.coursesService.assignFaculty(courseId, dto.facultyId, dto.semester, dto.academicYear);
  }
}
