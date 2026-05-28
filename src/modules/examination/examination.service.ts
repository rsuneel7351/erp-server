import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { ExamType } from '@prisma/client';

@Injectable()
export class ExaminationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: any) {
    return this.prisma.examination.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        type: dto.type,
        totalMarks: dto.totalMarks,
        passingMarks: dto.passingMarks,
        date: dto.date ? new Date(dto.date) : undefined,
        duration: dto.duration,
        venue: dto.venue,
        instructions: dto.instructions,
        isPublished: dto.isPublished ?? false },
      include: { course: { select: { id: true, code: true, name: true } } } });
  }

  async findAll(filters: PaginationDto & { courseId?: string; type?: ExamType; isPublished?: boolean }) {
    const { page = 1, limit = 10, search, courseId, type, isPublished } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(courseId && { courseId }),
      ...(type && { type }),
      ...(isPublished !== undefined && { isPublished }),
      ...(search && { title: { contains: search, mode: 'insensitive' } }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.examination.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { course: { select: { id: true, code: true, name: true } } } }),
      this.prisma.examination.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const exam = await this.prisma.examination.findFirst({
      where: { id },
      include: {
        course: true,
        schedule: true,
        results: { include: { student: { include: { user: { select: { firstName: true, lastName: true } } } } } } } });
    if (!exam) throw new NotFoundException('Examination not found');
    return exam;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.examination.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.date && { date: new Date(dto.date) }) } });
  }

  async publish(id: string) {
    await this.findOne(id);
    return this.prisma.examination.update({ where: { id }, data: { isPublished: true } });
  }

  // ─── Results ──────────────────────────────────
  async bulkUploadResults(examinationId: string, results: Array<{ studentId: string; marksObtained: number; grade?: string; remarks?: string; isAbsent?: boolean }>) {
    const created = await this.prisma.$transaction(
      results.map((r) =>
        this.prisma.examResult.upsert({
          where: { examinationId_studentId: { examinationId, studentId: r.studentId } },
          update: { marksObtained: r.marksObtained, grade: r.grade, remarks: r.remarks, isAbsent: r.isAbsent ?? false },
          create: { examinationId, ...r, publishedAt: new Date() } }),
      ),
    );
    return { processed: created.length };
  }

  async getResults(examinationId: string, filters: PaginationDto) {
    const { page = 1, limit = 20 } = filters;
    const skip = (page - 1) * limit;
    const where = { examinationId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.examResult.findMany({
        where,
        skip,
        take: limit,
        include: { student: { include: { user: { select: { firstName: true, lastName: true, email: true } } } } } }),
      this.prisma.examResult.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async getStudentResults(studentId: string, filters: PaginationDto) {
    const { page = 1, limit = 20 } = filters;
    const skip = (page - 1) * limit;
    const where = { studentId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.examResult.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { examination: { include: { course: { select: { code: true, name: true } } } } } }),
      this.prisma.examResult.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async applyRecheck(resultId: string) {
    return this.prisma.examResult.update({
      where: { id: resultId },
      data: { reCheckApplied: true, reCheckStatus: 'PENDING' } });
  }
}
