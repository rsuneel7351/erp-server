import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { FeeStatus } from '@prisma/client';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Attendance Report ────────────────────────
  async getAttendanceReport(filters: { courseId?: string; fromDate?: string; toDate?: string }) {
    const { courseId, fromDate, toDate } = filters;
    const where: any = {
      attendance: {
        ...(courseId && { courseId }),
        ...((fromDate || toDate) && {
          date: {
            ...(fromDate && { gte: new Date(fromDate) }),
            ...(toDate && { lte: new Date(toDate) }) } }) } };

    const [total, byStatus] = await Promise.all([
      this.prisma.attendanceRecord.count({ where }),
      this.prisma.attendanceRecord.groupBy({ by: ['status'], where, _count: { _all: true } }),
    ]);

    return {
      totalRecords: total,
      byStatus: byStatus.map((r) => ({ status: r.status, count: r._count._all })) };
  }

  // ─── Fee Report ───────────────────────────────
  async getFeesReport() {
    const [structures, byStatus, totalCollected] = await Promise.all([
      this.prisma.feeStructure.count({ where: { isActive: true } }),
      this.prisma.feeRecord.groupBy({
        by: ['status'],
        where: {},
        _count: { _all: true },
        _sum: { amount: true } }),
      this.prisma.feePayment.aggregate({
        where: { feeRecord: {} },
        _sum: { amount: true } }),
    ]);
    return {
      totalStructures: structures,
      byStatus: byStatus.map((r) => ({ status: r.status, count: r._count._all, totalAmount: r._sum.amount ?? 0 })),
      totalCollected: totalCollected._sum.amount ?? 0 };
  }

  // ─── Student Report ───────────────────────────
  async getStudentReport() {
    const [total, byStatus, byDept, byYear] = await Promise.all([
      this.prisma.student.count({ where: {} }),
      this.prisma.student.groupBy({ by: ['status'], where: {}, _count: { _all: true } }),
      this.prisma.student.groupBy({
        by: ['departmentId'],
        where: {},
        _count: { _all: true } }),
      this.prisma.student.groupBy({ by: ['currentYear'], where: {}, _count: { _all: true } }),
    ]);
    return { total, byStatus: byStatus.map((r) => ({ status: r.status, count: r._count._all })), byYear: byYear.map((r) => ({ year: r.currentYear, count: r._count._all })) };
  }

  // ─── Examination Report ───────────────────────
  async getExaminationReport(filters: { courseId?: string }) {
    const { courseId } = filters;
    const where: any = { ...(courseId && { courseId }) };
    const [total, avgMarks, byType] = await Promise.all([
      this.prisma.examination.count({ where }),
      this.prisma.examResult.aggregate({
        where: { examination: where },
        _avg: { marksObtained: true },
        _max: { marksObtained: true },
        _min: { marksObtained: true } }),
      this.prisma.examination.groupBy({ by: ['type'], where, _count: { _all: true } }),
    ]);
    return {
      totalExams: total,
      averageMarks: avgMarks._avg.marksObtained,
      maxMarks: avgMarks._max.marksObtained,
      minMarks: avgMarks._min.marksObtained,
      byType: byType.map((r) => ({ type: r.type, count: r._count._all })) };
  }

  // ─── Faculty Report ───────────────────────────
  async getFacultyReport() {
    const [total, byDept, activeCount] = await Promise.all([
      this.prisma.faculty.count({ where: {} }),
      this.prisma.faculty.groupBy({ by: ['departmentId'], where: {}, _count: { _all: true } }),
      this.prisma.faculty.count({ where: { isActive: true } }),
    ]);
    return { total, active: activeCount, byDepartment: byDept.map((r) => ({ departmentId: r.departmentId, count: r._count._all })) };
  }
}
