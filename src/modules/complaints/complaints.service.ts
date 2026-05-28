import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { ComplaintStatus, ComplaintPriority } from '@prisma/client';

@Injectable()
export class ComplaintsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: {
    subject: string; description: string; category?: string;
    priority?: ComplaintPriority; studentId?: string; attachmentUrl?: string;
  }) {
    return this.prisma.complaint.create({ data: { ...dto } });
  }

  async findAll(filters: PaginationDto & { status?: ComplaintStatus; priority?: ComplaintPriority; category?: string }) {
    const { page = 1, limit = 10, search, status, priority, category } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      ...(status && { status }),
      ...(priority && { priority }),
      ...(category && { category }),
      ...(search && {
        OR: [
          { subject: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ] }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.complaint.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          student: { include: { user: { select: { firstName: true, lastName: true } } } },
          escalations: true } }),
      this.prisma.complaint.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const complaint = await this.prisma.complaint.findFirst({
      where: { id },
      include: {
        student: { include: { user: { select: { firstName: true, lastName: true, email: true } } } },
        escalations: { orderBy: { escalatedAt: 'desc' } } } });
    if (!complaint) throw new NotFoundException('Complaint not found');
    return complaint;
  }

  async updateStatus(id: string, status: ComplaintStatus, assignedTo?: string) {
    await this.findOne(id);
    return this.prisma.complaint.update({
      where: { id },
      data: {
        status,
        ...(assignedTo && { assignedTo }),
        ...(status === ComplaintStatus.RESOLVED && { resolvedAt: new Date() }) } });
  }

  async escalate(id: string, escalatedTo: string, reason?: string) {
    await this.findOne(id);
    const [escalation] = await this.prisma.$transaction([
      this.prisma.complaintEscalation.create({
        data: { complaintId: id, escalatedTo, reason } }),
      this.prisma.complaint.update({
        where: { id },
        data: { status: ComplaintStatus.ESCALATED } }),
    ]);
    return escalation;
  }

  async getEscalations(id: string) {
    await this.findOne(id);
    return this.prisma.complaintEscalation.findMany({
      where: { complaintId: id },
      orderBy: { escalatedAt: 'desc' } });
  }
}
