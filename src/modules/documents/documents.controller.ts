import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { DocumentsService } from './documents.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('documents')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('student/:studentId')
  @ApiOperation({ summary: 'Upload a document for a student (admission letter, ID card, etc.)' })
  @ApiParam({ name: 'studentId' })
  upload(
    @Param('studentId') studentId: string,
    @CurrentUser('id') uploadedBy: string,
    @Body() dto: any,
  ) {
    return this.documentsService.upload(studentId, uploadedBy, dto);
  }

  @Get('student/:studentId')
  @ApiOperation({ summary: 'Get all documents for a student' })
  @ApiParam({ name: 'studentId' })
  findByStudent(@Param('studentId') studentId: string, @Query() filters: PaginationDto) {
    return this.documentsService.findByStudent(studentId, filters);
  }

  @Patch(':id/verify')
  @ApiOperation({ summary: 'Mark a document as verified' })
  @ApiParam({ name: 'id' })
  verify(@Param('id') id: string, @CurrentUser('id') verifiedBy: string) {
    return this.documentsService.verify(id, verifiedBy);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a document' })
  @ApiParam({ name: 'id' })
  remove(@Param('id') id: string) {
    return this.documentsService.remove(id);
  }
}
