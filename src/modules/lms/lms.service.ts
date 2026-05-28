import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class LmsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Resources ────────────────────────────────
  async addResource(
    moduleId: string,
    dto: { title: string; type: string; url: string; description?: string; order: number; isPublished?: boolean },
  ) {
    return this.prisma.lmsResource.create({ data: { moduleId, ...dto } });
  }

  async getResources(moduleId: string) {
    return this.prisma.lmsResource.findMany({
      where: { moduleId },
      orderBy: { order: 'asc' } });
  }

  async updateResource(id: string, dto: Partial<{ title: string; url: string; description: string; order: number; isPublished: boolean }>) {
    return this.prisma.lmsResource.update({ where: { id }, data: dto });
  }

  async deleteResource(id: string) {
    await this.prisma.lmsResource.delete({ where: { id } });
    return { message: 'Resource deleted' };
  }

  // ─── Session Plans ────────────────────────────
  async addSessionPlan(
    moduleId: string,
    dto: { title: string; description?: string; duration?: number; topics?: string[]; order: number; date?: string },
  ) {
    return this.prisma.sessionPlan.create({
      data: {
        moduleId,
        title: dto.title,
        description: dto.description,
        duration: dto.duration,
        topics: dto.topics ?? [],
        order: dto.order,
        date: dto.date ? new Date(dto.date) : undefined } });
  }

  async getSessionPlans(moduleId: string) {
    return this.prisma.sessionPlan.findMany({
      where: { moduleId },
      orderBy: { order: 'asc' } });
  }

  async updateSessionPlan(id: string, dto: any) {
    return this.prisma.sessionPlan.update({ where: { id }, data: dto });
  }

  async deleteSessionPlan(id: string) {
    await this.prisma.sessionPlan.delete({ where: { id } });
    return { message: 'Session plan deleted' };
  }

  // ─── Module detail ────────────────────────────
  async getModuleDetail(moduleId: string) {
    const module = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      include: {
        resources: { orderBy: { order: 'asc' } },
        sessionPlans: { orderBy: { order: 'asc' } },
        course: { select: { id: true, code: true, name: true } } } });
    if (!module) throw new NotFoundException('Module not found');
    return module;
  }
}
