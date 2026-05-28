import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { BlogsService } from './blogs.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('blogs')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('blogs')
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new blog or newsletter post' })
  create(
    @CurrentUser('id') authorId: string,
    @Body() dto: any,
  ) {
    return this.blogsService.create(authorId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List blogs — filter by status, category, search' })
  findAll(@Query() filters: PaginationDto) {
    return this.blogsService.findAll(filters);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get blog by slug (increments view count)' })
  @ApiParam({ name: 'slug', description: 'URL slug of the blog post' })
  findBySlug(@Param('slug') slug: string) {
    return this.blogsService.findBySlug(slug);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a blog post' })
  @ApiParam({ name: 'id' })
  update(@Param('id') id: string, @Body() dto: any) {
    return this.blogsService.update(id, dto);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a blog post (sets status=PUBLISHED and publishedAt)' })
  @ApiParam({ name: 'id' })
  publish(@Param('id') id: string) {
    return this.blogsService.publish(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a blog post' })
  @ApiParam({ name: 'id' })
  remove(@Param('id') id: string) {
    return this.blogsService.remove(id);
  }
}
