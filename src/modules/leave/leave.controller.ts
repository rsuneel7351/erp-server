import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { LeaveService } from './leave.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('leave')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('leave')
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Post()
  @ApiOperation({ summary: 'Apply for leave (student or faculty)' })
  apply(@CurrentUser('id') userId: string, @Body() dto: any) {
    return this.leaveService.apply(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List leave requests — filter by status, type, userId' })
  findAll(@Query() filters: PaginationDto) {
    return this.leaveService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get leave request detail' })
  @ApiParam({ name: 'id' })
  findOne(@Param('id') id: string) {
    return this.leaveService.findOne(id);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a leave request' })
  @ApiParam({ name: 'id' })
  approve(
    @CurrentUser('id') approverId: string,
    @Param('id') id: string,
    @Body() dto: { remarks?: string },
  ) {
    return this.leaveService.approve(id, approverId, dto.remarks);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a leave request' })
  @ApiParam({ name: 'id' })
  reject(
    @CurrentUser('id') approverId: string,
    @Param('id') id: string,
    @Body() dto: { remarks?: string },
  ) {
    return this.leaveService.reject(id, approverId, dto.remarks);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a leave request (by requester)' })
  @ApiParam({ name: 'id' })
  cancel(@Param('id') id: string) {
    return this.leaveService.cancel(id);
  }
}
