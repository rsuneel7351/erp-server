#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const modules = [
  'tenants', 'users', 'roles', 'faculty', 'attendance',
  'courses', 'lms', 'examination', 'fees', 'timetable',
  'leave', 'complaints', 'notifications', 'documents',
  'feedback', 'blogs', 'reports', 'audit'
];

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const toPascal = (s) => s.split('-').map(capitalize).join('');

modules.forEach((mod) => {
  const pascal = toPascal(mod);
  const baseDir = path.join(__dirname, 'src/modules', mod);
  
  // Module file
  const moduleContent = `import { Module } from '@nestjs/common';
import { ${pascal}Controller } from './${mod}.controller';
import { ${pascal}Service } from './${mod}.service';

@Module({
  controllers: [${pascal}Controller],
  providers: [${pascal}Service],
  exports: [${pascal}Service],
})
export class ${pascal}Module {}
`;

  // Service file
  const serviceContent = `import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class ${pascal}Service {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string, filters: PaginationDto) {
    const { page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      (this.prisma as any).${mod === 'lms' ? 'lmsResource' : mod === 'timetable' ? 'timetable' : mod.replace(/s$/, '')}.findMany({ where: { tenantId }, skip, take: limit }),
      (this.prisma as any).${mod === 'lms' ? 'lmsResource' : mod === 'timetable' ? 'timetable' : mod.replace(/s$/, '')}.count({ where: { tenantId } }),
    ]);
    return paginate(items, total, page, limit);
  }
}
`;

  // Controller file
  const controllerContent = `import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ${pascal}Service } from './${mod}.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('${mod}')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('${mod}')
export class ${pascal}Controller {
  constructor(private readonly ${mod}Service: ${pascal}Service) {}

  @Get()
  @ApiOperation({ summary: 'Get all ${mod}' })
  findAll(@CurrentUser('tenantId') tenantId: string, @Query() filters: PaginationDto) {
    return this.${mod}Service.findAll(tenantId, filters);
  }
}
`;

  const moduleFile = path.join(baseDir, `${mod}.module.ts`);
  const serviceFile = path.join(baseDir, `${mod}.service.ts`);
  const controllerFile = path.join(baseDir, `${mod}.controller.ts`);

  if (!fs.existsSync(moduleFile)) {
    fs.writeFileSync(moduleFile, moduleContent);
    console.log(`Created: ${moduleFile}`);
  }
  if (!fs.existsSync(serviceFile)) {
    fs.writeFileSync(serviceFile, serviceContent);
    console.log(`Created: ${serviceFile}`);
  }
  if (!fs.existsSync(controllerFile)) {
    fs.writeFileSync(controllerFile, controllerContent);
    console.log(`Created: ${controllerFile}`);
  }
});

console.log('Done! All module stubs created.');
