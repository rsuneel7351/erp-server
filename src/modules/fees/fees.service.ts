import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { FeeStatus, PaymentMethod } from '@prisma/client';

@Injectable()
export class FeesService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Fee Structures ───────────────────────────
  async createStructure(dto: { name: string; description?: string; academicYear: string; semester?: number; amount: number; dueDate?: string }) {
    return this.prisma.feeStructure.create({
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined } });
  }

  async listStructures(filters: PaginationDto) {
    const { page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.feeStructure.findMany({
        where: { isActive: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' } }),
      this.prisma.feeStructure.count({ where: { isActive: true } }),
    ]);
    return paginate(items, total, page, limit);
  }

  // ─── Fee Records ──────────────────────────────
  async createRecord(dto: { studentId: string; feeStructureId?: string; amount: number; discount?: number; fine?: number; dueDate?: string; description?: string }) {
    return this.prisma.feeRecord.create({
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined },
      include: { student: { include: { user: { select: { firstName: true, lastName: true } } } }, feeStructure: true } });
  }

  async getStudentFees(studentId: string, filters: PaginationDto) {
    const { page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;
    const where = { studentId };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.feeRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { feeStructure: true, payments: true } }),
      this.prisma.feeRecord.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async updateFeeStatus(id: string, status: FeeStatus) {
    return this.prisma.feeRecord.update({ where: { id }, data: { status } });
  }

  // ─── Payments ─────────────────────────────────
  async recordPayment(dto: { feeRecordId: string; amount: number; method: PaymentMethod; transactionId?: string; receiptNumber?: string; receiptUrl?: string; remarks?: string }) {
    const feeRecord = await this.prisma.feeRecord.findUnique({ where: { id: dto.feeRecordId }, include: { payments: true } });
    if (!feeRecord) throw new NotFoundException('Fee record not found');

    const payment = await this.prisma.feePayment.create({ data: { ...dto, paidAt: new Date() } });

    // Recalculate status
    const totalPaid = feeRecord.payments.reduce((s, p) => s + p.amount, 0) + dto.amount;
    const net = feeRecord.amount - feeRecord.discount + feeRecord.fine;
    const newStatus = totalPaid >= net ? FeeStatus.PAID : FeeStatus.PARTIALLY_PAID;
    await this.prisma.feeRecord.update({ where: { id: dto.feeRecordId }, data: { status: newStatus } });

    return payment;
  }

  async getPaymentHistory(feeRecordId: string) {
    return this.prisma.feePayment.findMany({
      where: { feeRecordId },
      orderBy: { paidAt: 'desc' } });
  }

  // ─── Summary ──────────────────────────────────
  async getSummary() {
    const [total, paid, pending, overdue] = await Promise.all([
      this.prisma.feeRecord.aggregate({ where: {}, _sum: { amount: true } }),
      this.prisma.feeRecord.aggregate({ where: { status: FeeStatus.PAID }, _sum: { amount: true } }),
      this.prisma.feeRecord.count({ where: { status: FeeStatus.PENDING } }),
      this.prisma.feeRecord.count({ where: { status: FeeStatus.OVERDUE } }),
    ]);
    return {
      totalAmount: total._sum.amount ?? 0,
      paidAmount: paid._sum.amount ?? 0,
      pendingCount: pending,
      overdueCount: overdue };
  }
}
