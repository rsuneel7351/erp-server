import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ComplaintsService } from './complaints.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('complaints')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('complaints')
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post()
  @ApiOperation({ summary: 'Raise a new complaint or suggestion' })
  create(@Body() dto: any) {
    return this.complaintsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List complaints — filter by status, priority, category, search' })
  findAll(@Query() filters: PaginationDto) {
    return this.complaintsService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get complaint detail with escalation history' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.complaintsService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update complaint status (assign, resolve, close)' })
  @ApiParam({ name: 'id' })
  updateStatus(@Param('id') id: string, @Body() dto: any) {
    return this.complaintsService.updateStatus(id, dto.status, dto.assignedTo);
  }

  @Post(':id/escalate')
  @ApiOperation({ summary: 'Escalate a complaint to the next level' })
  @ApiParam({ name: 'id' })
  escalate(
    @Param('id') id: string,
    @Body() dto: { escalatedTo: string; reason?: string },
  ) {
    return this.complaintsService.escalate(id, dto.escalatedTo, dto.reason);
  }

  @Get(':id/escalations')
  @ApiOperation({ summary: 'Get escalation trail for a complaint' })
  @ApiParam({ name: 'id' })
  getEscalations(@Param('id') id: string) {
    return this.complaintsService.getEscalations(id);
  }
}
