import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { LmsService } from './lms.service';
import { IsString, IsOptional, IsBoolean, IsInt, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class CreateResourceDto {
  @ApiProperty() @IsString() title: string;
  @ApiProperty({ description: 'VIDEO | PDF | LINK | DOCUMENT' }) @IsString() type: string;
  @ApiProperty() @IsString() url: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @Type(() => Number) @IsInt() order: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublished?: boolean;
}

class CreateSessionPlanDto {
  @ApiProperty() @IsString() title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() duration?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) topics?: string[];
  @ApiProperty() @Type(() => Number) @IsInt() order: number;
  @ApiPropertyOptional() @IsOptional() @IsString() date?: string;
}

@ApiTags('lms')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('lms')
export class LmsController {
  constructor(private readonly lmsService: LmsService) {}

  @Get('modules/:moduleId')
  @ApiOperation({ summary: 'Get module detail with resources and session plans' })
  @ApiParam({ name: 'moduleId' })
  getModuleDetail(@Param('moduleId') moduleId: string) {
    return this.lmsService.getModuleDetail(moduleId);
  }

  // ─── Resources ────────────────────────────────
  @Post('modules/:moduleId/resources')
  @ApiOperation({ summary: 'Add a resource to a module (video, pdf, link, document)' })
  @ApiParam({ name: 'moduleId' })
  addResource(@Param('moduleId') moduleId: string, @Body() dto: CreateResourceDto) {
    return this.lmsService.addResource(moduleId, dto);
  }

  @Get('modules/:moduleId/resources')
  @ApiOperation({ summary: 'Get all resources for a module' })
  @ApiParam({ name: 'moduleId' })
  getResources(@Param('moduleId') moduleId: string) {
    return this.lmsService.getResources(moduleId);
  }

  @Patch('resources/:id')
  @ApiOperation({ summary: 'Update a resource' })
  @ApiParam({ name: 'id' })
  updateResource(@Param('id') id: string, @Body() dto: Partial<CreateResourceDto>) {
    return this.lmsService.updateResource(id, dto);
  }

  @Delete('resources/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a resource' })
  @ApiParam({ name: 'id' })
  deleteResource(@Param('id') id: string) {
    return this.lmsService.deleteResource(id);
  }

  // ─── Session Plans ────────────────────────────
  @Post('modules/:moduleId/sessions')
  @ApiOperation({ summary: 'Add a session plan to a module' })
  @ApiParam({ name: 'moduleId' })
  addSessionPlan(@Param('moduleId') moduleId: string, @Body() dto: CreateSessionPlanDto) {
    return this.lmsService.addSessionPlan(moduleId, dto);
  }

  @Get('modules/:moduleId/sessions')
  @ApiOperation({ summary: 'Get all session plans for a module' })
  @ApiParam({ name: 'moduleId' })
  getSessionPlans(@Param('moduleId') moduleId: string) {
    return this.lmsService.getSessionPlans(moduleId);
  }

  @Patch('sessions/:id')
  @ApiOperation({ summary: 'Update a session plan' })
  @ApiParam({ name: 'id' })
  updateSessionPlan(@Param('id') id: string, @Body() dto: Partial<CreateSessionPlanDto>) {
    return this.lmsService.updateSessionPlan(id, dto);
  }

  @Delete('sessions/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a session plan' })
  @ApiParam({ name: 'id' })
  deleteSessionPlan(@Param('id') id: string) {
    return this.lmsService.deleteSessionPlan(id);
  }
}
