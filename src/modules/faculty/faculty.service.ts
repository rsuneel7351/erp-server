import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { AttendanceStatus, Gender } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';

@Injectable()
export class FacultyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async create(dto: {
    email: string; password?: string; firstName: string; lastName: string; phone?: string;
    employeeId: string; designation?: string; qualification?: string; specialization?: string;
    experience?: number; joiningDate?: string; gender?: Gender; bloodGroup?: string;
    address?: string; dateOfBirth?: string; departmentId?: string;
  }) {
    const existingEmail = await this.prisma.user.findFirst({ where: { email: dto.email } });
    if (existingEmail) throw new ConflictException('Email already registered');

    const existingEmp = await this.prisma.faculty.findFirst({ where: { employeeId: dto.employeeId } });
    if (existingEmp) throw new ConflictException('Employee ID already exists');

    const rawPassword = dto.password || crypto.randomBytes(6).toString('hex');
    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const facultyRole = await this.prisma.role.findFirst({ where: { name: 'Faculty' } });

    const { email, password, firstName, lastName, phone, ...facultyData } = dto;

    const faculty = await this.prisma.faculty.create({
      data: {
        employeeId: dto.employeeId,
        designation: dto.designation,
        qualification: dto.qualification,
        specialization: dto.specialization,
        experience: dto.experience,
        joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : undefined,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        address: dto.address,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        departmentId: dto.departmentId,
        user: {
          create: {
            email,
            password: hashedPassword,
            firstName,
            lastName,
            phone,
            ...(facultyRole && { roles: { create: { roleId: facultyRole.id } } }) } } } as any,
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } }, department: true } });

    // Send welcome email
    await this.mailService.sendWelcomeEmail(email, `${firstName} ${lastName}`, rawPassword);

    return faculty;
  }

  async findAll(filters: PaginationDto & { departmentId?: string; isActive?: boolean }) {
    const { page = 1, limit = 10, search, departmentId, isActive } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      ...(departmentId && { departmentId }),
      ...(isActive !== undefined && { isActive }),
      ...(search && {
        OR: [
          { user: { firstName: { contains: search, mode: 'insensitive' } } },
          { user: { lastName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
          { employeeId: { contains: search, mode: 'insensitive' } },
        ] }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.faculty.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatarUrl: true } },
          department: { select: { id: true, name: true, code: true } } } }),
      this.prisma.faculty.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const faculty = await this.prisma.faculty.findFirst({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatarUrl: true } },
        department: true,
        courseAssignments: { include: { course: { select: { id: true, code: true, name: true } } } } } });
    if (!faculty) throw new NotFoundException('Faculty not found');
    return faculty;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);
    const { firstName, lastName, phone, ...facultyData } = dto;
    const faculty = await this.prisma.faculty.findFirst({ where: { id } });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: faculty!.userId },
        data: { ...(firstName && { firstName }), ...(lastName && { lastName }), ...(phone && { phone }) } }),
      this.prisma.faculty.update({
        where: { id },
        data: {
          ...facultyData,
          ...(dto.joiningDate && { joiningDate: new Date(dto.joiningDate) }),
          ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }) } }),
    ]);
    return this.findOne(id);
  }

  async remove(id: string) {
    const faculty = await this.findOne(id);
    await this.prisma.user.delete({ where: { id: faculty.userId } });
    return { message: 'Faculty deleted' };
  }

  // ─── Faculty Attendance ───────────────────────
  async markSelfAttendance(facultyId: string, dto: { date: string; status: AttendanceStatus; checkIn?: string; checkOut?: string; remarks?: string }) {
    return this.prisma.facultyAttendance.upsert({
      where: { facultyId_date: { facultyId, date: new Date(dto.date) } },
      update: { status: dto.status, checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined, checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined, remarks: dto.remarks },
      create: { facultyId, date: new Date(dto.date), status: dto.status, checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined, checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined, remarks: dto.remarks } });
  }

  async getAttendanceHistory(facultyId: string, filters: PaginationDto & { fromDate?: string; toDate?: string }) {
    const { page = 1, limit = 20, fromDate, toDate } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      facultyId,
      ...((fromDate || toDate) && {
        date: { ...(fromDate && { gte: new Date(fromDate) }), ...(toDate && { lte: new Date(toDate) }) } }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.facultyAttendance.findMany({ where, skip, take: limit, orderBy: { date: 'desc' } }),
      this.prisma.facultyAttendance.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async getCourses(id: string) {
    await this.findOne(id);
    return this.prisma.facultyCourse.findMany({
      where: { facultyId: id, isActive: true },
      include: { course: { include: { department: { select: { name: true } } } } } });
  }
}
