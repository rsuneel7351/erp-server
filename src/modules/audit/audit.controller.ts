import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuditService } from './audit.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { QueryAuditDto } from './dto/query-audit.dto';

@ApiTags('audit')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'List audit logs for current tenant', description: 'Returns paginated audit trail with user info. Filter by action, module, date range.' })
  @ApiResponse({ status: 200, description: 'Paginated audit log entries' })
  findAll(
    @Query() filters: QueryAuditDto,
  ) {
    return this.auditService.findAll(filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Audit log statistics', description: 'Returns count breakdown by action and top modules.' })
  getStats() {
    return this.auditService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single audit log entry' })
  @ApiParam({ name: 'id', description: 'Audit log ID (cuid)' })
  @ApiResponse({ status: 200, description: 'Audit log entry detail' })
  @ApiResponse({ status: 404, description: 'Not found' })
  findOne(
    @Param('id') id: string,
  ) {
    return this.auditService.findOne(id);
  }
}
