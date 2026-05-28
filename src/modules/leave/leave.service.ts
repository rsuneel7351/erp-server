import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { LeaveStatus, LeaveType } from '@prisma/client';

@Injectable()
export class LeaveService {
  constructor(private readonly prisma: PrismaService) {}

  async apply(userId: string, dto: {
    type: LeaveType; fromDate: string; toDate: string; days: number;
    reason: string; studentId?: string; facultyId?: string; attachmentUrl?: string;
  }) {
    return this.prisma.leaveRequest.create({
      data: {
        userId,
        type: dto.type,
        fromDate: new Date(dto.fromDate),
        toDate: new Date(dto.toDate),
        days: dto.days,
        reason: dto.reason,
        studentId: dto.studentId,
        facultyId: dto.facultyId,
        attachmentUrl: dto.attachmentUrl } });
  }

  async findAll(filters: PaginationDto & { status?: LeaveStatus; type?: LeaveType; userId?: string }) {
    const { page = 1, limit = 10, status, type, userId } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      ...(status && { status }),
      ...(type && { type }),
      ...(userId && { userId }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.leaveRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
          student: { select: { enrollmentNumber: true } },
          faculty: { select: { employeeId: true } } } }),
      this.prisma.leaveRequest.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const leave = await this.prisma.leaveRequest.findFirst({
      where: { id },
      include: { user: { select: { firstName: true, lastName: true, email: true } } } });
    if (!leave) throw new NotFoundException('Leave request not found');
    return leave;
  }

  async approve(id: string, approverId: string, remarks?: string) {
    await this.findOne(id);
    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: LeaveStatus.APPROVED, approvedBy: approverId, approvedAt: new Date(), remarks } });
  }

  async reject(id: string, approverId: string, remarks?: string) {
    await this.findOne(id);
    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: LeaveStatus.REJECTED, approvedBy: approverId, rejectedAt: new Date(), remarks } });
  }

  async cancel(id: string) {
    await this.findOne(id);
    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: LeaveStatus.CANCELLED } });
  }
}
