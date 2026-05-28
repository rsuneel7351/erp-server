import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PaginationDto } from '../../common/dto/pagination.dto';

class CreateRoleDto {
  @IsString() name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() permissionIds?: string[];
}

class UpdateRoleDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() permissionIds?: string[];
}

@ApiTags('roles')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Get all roles with permissions' })
  findAll(@Query() filters: PaginationDto) {
    return this.rolesService.findAll(filters);
  }

  @Get('permissions')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Get all available permissions grouped by module' })
  getAllPermissions() {
    return this.rolesService.getAllPermissions();
  }

  @Get(':id')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Get a role by ID' })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Post()
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Create a new custom role' })
  create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Patch(':id')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Update role name, description, or permissions' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('Super Admin')
  @ApiOperation({ summary: 'Delete a custom role (system roles protected)' })
  remove(@Param('id') id: string) {
    return this.rolesService.remove(id);
  }

  @Post('assign-user')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Assign a role to a user' })
  assignRole(@Body() body: { userId: string; roleId: string }) {
    return this.rolesService.assignRoleToUser(body.userId, body.roleId);
  }

  @Delete('remove-user')
  @Roles('Super Admin', 'Admin')
  @ApiOperation({ summary: 'Remove a role from a user' })
  removeRole(@Body() body: { userId: string; roleId: string }) {
    return this.rolesService.removeRoleFromUser(body.userId, body.roleId);
  }
}
