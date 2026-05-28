import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class TimetableService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: { batchId?: string; semester?: number; academicYear?: string }) {
    return this.prisma.timetable.create({ data: { ...dto } });
  }

  async findAll() {
    return this.prisma.timetable.findMany({
      where: { isActive: true },
      include: {
        batch: { select: { id: true, name: true, code: true } },
        slots: { include: { course: { select: { id: true, code: true, name: true } } }, orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] } } });
  }

  async addSlot(timetableId: string, dto: {
    courseId: string; dayOfWeek: number; startTime: string; endTime: string; room?: string;
  }) {
    return this.prisma.timetableSlot.create({ data: { timetableId, ...dto } });
  }

  async getSlots(timetableId: string) {
    return this.prisma.timetableSlot.findMany({
      where: { timetableId },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      include: { course: { select: { id: true, code: true, name: true } } } });
  }

  async getBatchTimetable(batchId: string) {
    return this.prisma.timetable.findFirst({
      where: { batchId, isActive: true },
      include: {
        slots: {
          include: { course: { select: { id: true, code: true, name: true } } },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] } } });
  }

  async getFacultySchedule(facultyId: string) {
    // Get all courses the faculty teaches, then get timetable slots for those courses
    const assignments = await this.prisma.facultyCourse.findMany({
      where: { facultyId, isActive: true },
      select: { courseId: true } });
    const courseIds = assignments.map((a) => a.courseId);
    return this.prisma.timetableSlot.findMany({
      where: { courseId: { in: courseIds } },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      include: {
        course: { select: { id: true, code: true, name: true } },
        timetable: { select: { batch: { select: { name: true } }, semester: true } } } });
  }

  async deleteSlot(id: string) {
    await this.prisma.timetableSlot.delete({ where: { id } });
    return { message: 'Slot deleted' };
  }
}
