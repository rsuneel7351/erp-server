import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ExaminationService } from './examination.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('examination')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('examination')
export class ExaminationController {
  constructor(private readonly examinationService: ExaminationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new examination' })
  create(@Body() dto: any) {
    return this.examinationService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List examinations with filters (courseId, type, isPublished)' })
  findAll(@Query() filters: PaginationDto) {
    return this.examinationService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get examination detail with results' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.examinationService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update examination details' })
  @ApiParam({ name: 'id' })
  update(@Param('id') id: string, @Body() dto: any) {
    return this.examinationService.update(id, dto);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish examination (make visible to students)' })
  @ApiParam({ name: 'id' })
  publish(@Param('id') id: string) {
    return this.examinationService.publish(id);
  }

  @Post(':id/results')
  @ApiOperation({ summary: 'Bulk upload exam results for an examination' })
  @ApiParam({ name: 'id', description: 'Examination ID' })
  bulkResults(@Param('id') id: string, @Body() dto: { results: any[] }) {
    return this.examinationService.bulkUploadResults(id, dto.results);
  }

  @Get(':id/results')
  @ApiOperation({ summary: 'List all results for an examination' })
  @ApiParam({ name: 'id' })
  getResults(
    @Param('id') id: string,
    @Query() filters: PaginationDto,
  ) {
    return this.examinationService.getResults(id, filters);
  }

  @Get('student/:studentId/results')
  @ApiOperation({ summary: 'Get all examination results for a student' })
  @ApiParam({ name: 'studentId' })
  getStudentResults(@Param('studentId') studentId: string, @Query() filters: PaginationDto) {
    return this.examinationService.getStudentResults(studentId, filters);
  }

  @Post('results/:resultId/recheck')
  @ApiOperation({ summary: 'Apply for result rechecking' })
  @ApiParam({ name: 'resultId' })
  applyRecheck(@Param('resultId') resultId: string) {
    return this.examinationService.applyRecheck(resultId);
  }
}
