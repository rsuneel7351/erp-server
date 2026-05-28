import {
  Controller,
  Get,
  Param,
  Query,
  Delete,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
  HttpCode,
  HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { LoggerService } from './logger.service';
import { QueryLogsDto } from './dto/query-logs.dto';

@ApiTags('logs')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('logs')
export class LoggerController {
  constructor(private readonly loggerService: LoggerService) {}

  // ─── GET /logs ────────────────────────────────
  @Get()
  @ApiOperation({
    summary: 'Query system logs',
    description:
      'Returns paginated system logs. Supports filtering by level, context, tenant, date range, and text search.' })
  @ApiResponse({ status: 200, description: 'Paginated log entries' })
  findAll(@Query() filters: QueryLogsDto) {
    return this.loggerService.findAll(filters);
  }

  // ─── GET /logs/stats ──────────────────────────
  @Get('stats')
  @ApiOperation({
    summary: 'Log statistics',
    description: 'Returns total log count grouped by level and errors in the last 24 hours.' })
  @ApiResponse({ status: 200, description: 'Log statistics summary' })
  getStats() {
    return this.loggerService.getStats();
  }

  // ─── GET /logs/:id ────────────────────────────
  @Get(':id')
  @ApiOperation({ summary: 'Get a single log entry by ID' })
  @ApiParam({ name: 'id', description: 'SystemLog ID (cuid)' })
  @ApiResponse({ status: 200, description: 'Log entry detail' })
  @ApiResponse({ status: 404, description: 'Log entry not found' })
  findOne(@Param('id') id: string) {
    return this.loggerService.findOne(id);
  }

  // ─── DELETE /logs/cleanup ─────────────────────
  @Delete('cleanup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cleanup old logs',
    description: 'Deletes log entries older than the specified number of days (default: 30).' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Logs older than N days will be deleted (default 30)' })
  @ApiResponse({ status: 200, description: 'Number of deleted log entries' })
  cleanup(
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.loggerService.cleanup(days);
  }
}
