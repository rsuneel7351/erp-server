import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FeesService } from './fees.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('fees')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('fees')
export class FeesController {
  constructor(private readonly feesService: FeesService) {}

  // ─── Structures ───────────────────────────────
  @Post('structures')
  @ApiOperation({ summary: 'Create a fee structure (academic year template)' })
  createStructure(@Body() dto: any) {
    return this.feesService.createStructure(dto);
  }

  @Get('structures')
  @ApiOperation({ summary: 'List active fee structures for tenant' })
  listStructures(@Query() filters: PaginationDto) {
    return this.feesService.listStructures(filters);
  }

  // ─── Records ──────────────────────────────────
  @Post('records')
  @ApiOperation({ summary: 'Assign a fee to a student (create fee record)' })
  createRecord(@Body() dto: any) {
    return this.feesService.createRecord(dto);
  }

  @Get('records/student/:studentId')
  @ApiOperation({ summary: 'Get all fee records for a student' })
  @ApiParam({ name: 'studentId' })
  getStudentFees(@Param('studentId') studentId: string, @Query() filters: PaginationDto) {
    return this.feesService.getStudentFees(studentId, filters);
  }

  @Patch('records/:id/status')
  @ApiOperation({ summary: 'Update fee record status (PENDING/OVERDUE/WAIVED etc.)' })
  @ApiParam({ name: 'id' })
  updateStatus(@Param('id') id: string, @Body() dto: any) {
    return this.feesService.updateFeeStatus(id, dto.status);
  }

  // ─── Payments ─────────────────────────────────
  @Post('payments')
  @ApiOperation({ summary: 'Record a fee payment (auto-updates fee status)' })
  recordPayment(@Body() dto: any) {
    return this.feesService.recordPayment(dto);
  }

  @Get('payments/:feeRecordId')
  @ApiOperation({ summary: 'Get payment history for a fee record' })
  @ApiParam({ name: 'feeRecordId' })
  getPayments(@Param('feeRecordId') feeRecordId: string) {
    return this.feesService.getPaymentHistory(feeRecordId);
  }

  // ─── Summary ──────────────────────────────────
  @Get('reports/summary')
  @ApiOperation({ summary: 'Fee collection summary for the tenant' })
  getSummary() {
    return this.feesService.getSummary();
  }
}
