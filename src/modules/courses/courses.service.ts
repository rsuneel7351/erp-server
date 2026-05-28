import {
  Injectable,
  NotFoundException,
  ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { CourseStatus } from '@prisma/client';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: any) {
    const existing = await this.prisma.course.findFirst({
      where: { code: dto.code } });
    if (existing) throw new ConflictException('Course code already exists');

    return this.prisma.course.create({
      data: { ...dto },
      include: { department: { select: { id: true, name: true } } } });
  }

  async findAll(filters: PaginationDto & { departmentId?: string; semester?: number; status?: CourseStatus }) {
    const { page = 1, limit = 10, search, sortBy = 'createdAt', sortOrder = 'desc', departmentId, semester, status } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(departmentId && { departmentId }),
      ...(semester && { semester }),
      ...(status && { status }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
        ] }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          department: { select: { id: true, name: true, code: true } },
          faculty: { include: { faculty: { include: { user: { select: { firstName: true, lastName: true } } } } } },
          _count: { select: { enrollments: true, modules: true } } } }),
      this.prisma.course.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findFirst({
      where: { id },
      include: {
        department: true,
        faculty: { include: { faculty: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } } } },
        modules: { include: { resources: true, sessionPlans: true }, orderBy: { order: 'asc' } },
        _count: { select: { enrollments: true } } } });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    return this.prisma.course.update({
      where: { id },
      data: dto,
      include: { department: { select: { id: true, name: true } } } });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.course.delete({ where: { id } });
    return { message: 'Course deleted' };
  }

  // ─── Modules ──────────────────────────────────
  async addModule(courseId: string, dto: { title: string; description?: string; order: number }) {
    return this.prisma.courseModule.create({ data: { courseId, ...dto } });
  }

  async getModules(courseId: string) {
    return this.prisma.courseModule.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: { resources: true, sessionPlans: true } });
  }

  // ─── Enrollment ───────────────────────────────
  async enroll(courseId: string, studentIds: string[]) {
    const created = await this.prisma.courseEnrollment.createMany({
      data: studentIds.map((studentId) => ({ studentId, courseId })),
      skipDuplicates: true });
    return { enrolled: created.count };
  }

  async getEnrollments(courseId: string, filters: PaginationDto) {
    const { page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;
    const where = { courseId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.courseEnrollment.findMany({
        where,
        skip,
        take: limit,
        include: {
          student: {
            include: { user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } } } } } }),
      this.prisma.courseEnrollment.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  // ─── Assign faculty ────────────────────────────
  async assignFaculty(courseId: string, facultyId: string, semester?: number, academicYear?: string) {
    return this.prisma.facultyCourse.upsert({
      where: { facultyId_courseId: { facultyId, courseId } },
      update: { semester, academicYear, isActive: true },
      create: { facultyId, courseId, semester, academicYear } });
  }
}
