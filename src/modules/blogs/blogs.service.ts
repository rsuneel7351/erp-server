import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { BlogStatus } from '@prisma/client';

@Injectable()
export class BlogsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(authorId: string, dto: {
    title: string; slug: string; content: string; excerpt?: string;
    coverImage?: string; category?: string; tags?: string[]; status?: BlogStatus;
  }) {
    const existing = await this.prisma.blog.findFirst({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('Slug already in use');
    return this.prisma.blog.create({
      data: { authorId, ...dto, tags: dto.tags ?? [] } });
  }

  async findAll(filters: PaginationDto & { status?: BlogStatus; category?: string }) {
    const { page = 1, limit = 10, search, status, category } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      ...(status && { status }),
      ...(category && { category }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { excerpt: { contains: search, mode: 'insensitive' } },
        ] }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, title: true, slug: true, excerpt: true, coverImage: true,
          category: true, tags: true, status: true, publishedAt: true, viewCount: true, createdAt: true } }),
      this.prisma.blog.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async findBySlug(slug: string) {
    const blog = await this.prisma.blog.findFirst({ where: { slug } });
    if (!blog) throw new NotFoundException('Blog not found');
    // Increment view count
    await this.prisma.blog.update({ where: { id: blog.id }, data: { viewCount: { increment: 1 } } });
    return blog;
  }

  async update(id: string, dto: any) {
    const blog = await this.prisma.blog.findFirst({ where: { id } });
    if (!blog) throw new NotFoundException('Blog not found');
    return this.prisma.blog.update({ where: { id }, data: dto });
  }

  async publish(id: string) {
    const blog = await this.prisma.blog.findFirst({ where: { id } });
    if (!blog) throw new NotFoundException('Blog not found');
    return this.prisma.blog.update({
      where: { id },
      data: { status: BlogStatus.PUBLISHED, publishedAt: new Date() } });
  }

  async remove(id: string) {
    const blog = await this.prisma.blog.findFirst({ where: { id } });
    if (!blog) throw new NotFoundException('Blog not found');
    await this.prisma.blog.delete({ where: { id } });
    return { message: 'Blog deleted' };
  }
}
