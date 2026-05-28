import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateAttendanceDto,
  FilterAttendanceDto,
  UpdateAttendanceRecordDto } from './dto/attendance.dto';
import { paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  // ─── Mark Attendance (bulk) ───────────────────
  async markAttendance(facultyId: string, dto: CreateAttendanceDto) {
    const date = new Date(dto.date);

    // Check if attendance already marked for this course+date
    const existing = await this.prisma.attendance.findFirst({
      where: { courseId: dto.courseId, date } });
    if (existing) throw new ConflictException('Attendance already marked for this date');

    const attendance = await this.prisma.attendance.create({
      data: {
        courseId: dto.courseId,
        facultyId,
        date,
        topic: dto.topic,
        notes: dto.notes,
        records: {
          create: dto.records.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks })) } },
      include: { records: { include: { student: { include: { user: { select: { firstName: true, lastName: true } } } } } } } });

    return attendance;
  }

  // ─── Get Attendance List ──────────────────────
  async findAll(filters: FilterAttendanceDto) {
    const { page = 1, limit = 10, courseId, studentId, fromDate, toDate, status } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(courseId && { courseId }),
      ...(fromDate || toDate
        ? {
            date: {
              ...(fromDate && { gte: new Date(fromDate) }),
              ...(toDate && { lte: new Date(toDate) }) } }
        : {}),
      ...(studentId && { records: { some: { studentId } } }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.attendance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          course: { select: { id: true, code: true, name: true } },
          records: {
            ...(status && { where: { status } }),
            include: {
              student: {
                include: { user: { select: { firstName: true, lastName: true } } } } } } } }),
      this.prisma.attendance.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  // ─── Get Student Attendance Summary ──────────
  async getStudentAttendanceSummary(studentId: string, courseId?: string) {
    const where: any = {
      attendance: { ...(courseId && { courseId }) },
      studentId };

    const [total, present, absent, late] = await Promise.all([
      this.prisma.attendanceRecord.count({ where }),
      this.prisma.attendanceRecord.count({ where: { ...where, status: 'PRESENT' } }),
      this.prisma.attendanceRecord.count({ where: { ...where, status: 'ABSENT' } }),
      this.prisma.attendanceRecord.count({ where: { ...where, status: 'LATE' } }),
    ]);

    const percentage = total > 0 ? Math.round(((present + late * 0.5) / total) * 100) : 0;

    return { total, present, absent, late, percentage };
  }

  // ─── Get Subject-Wise Attendance ──────────────
  async getSubjectWiseAttendance(studentId: string) {
    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: { studentId, isActive: true },
      include: { course: { select: { id: true, code: true, name: true } } } });

    const results = await Promise.all(
      enrollments.map(async (enrollment) => {
        const summary = await this.getStudentAttendanceSummary(
          studentId,
          enrollment.courseId,
        );
        return {
          course: enrollment.course,
          ...summary };
      }),
    );

    return results;
  }

  // ─── Update Attendance Record ─────────────────
  async updateRecord(recordId: string, dto: UpdateAttendanceRecordDto) {
    return this.prisma.attendanceRecord.update({
      where: { id: recordId },
      data: dto });
  }

  // ─── Get Attendance by Date for Faculty ───────
  async getByDateAndCourse(courseId: string, date: string) {
    return this.prisma.attendance.findFirst({
      where: { courseId, date: new Date(date) },
      include: {
        records: {
          include: {
            student: {
              include: { user: { select: { firstName: true, lastName: true, avatarUrl: true } } } } } } } });
  }
}
