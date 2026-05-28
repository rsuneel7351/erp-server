import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(dto: {
    studentId?: string; courseId?: string; facultyId?: string;
    subject?: string; message: string; rating?: number; isAnonymous?: boolean;
  }) {
    return this.prisma.feedback.create({ data: { ...dto } });
  }

  async findAll(filters: PaginationDto & { courseId?: string; facultyId?: string }) {
    const { page = 1, limit = 10, courseId, facultyId } = filters;
    const skip = (page - 1) * limit;
    const where: any = { ...(courseId && { courseId }), ...(facultyId && { facultyId }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.feedback.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          student: { include: { user: { select: { firstName: true, lastName: true } } } } } }),
      this.prisma.feedback.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async getCourseFeedbackSummary(courseId: string) {
    const [count, avg] = await Promise.all([
      this.prisma.feedback.count({ where: { courseId } }),
      this.prisma.feedback.aggregate({ where: { courseId, rating: { not: null } }, _avg: { rating: true } }),
    ]);
    return { totalResponses: count, averageRating: avg._avg.rating };
  }
}
