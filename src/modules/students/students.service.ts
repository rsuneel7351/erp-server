import {
  Injectable,
  NotFoundException,
  ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../database/prisma.service';
import { CreateStudentDto, UpdateStudentDto } from './dto/student.dto';
import { FilterStudentsDto } from './dto/filter-students.dto';
import { paginate } from '../../common/dto/pagination.dto';

import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';

@Injectable()
export class StudentsService {
  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
  ) {}

  // ─── Create Student ───────────────────────────
  async create(dto: CreateStudentDto) {
    // Check enrollment number uniqueness
    const existing = await this.prisma.student.findFirst({
      where: { enrollmentNumber: dto.enrollmentNumber } });
    if (existing) throw new ConflictException('Enrollment number already exists');

    const existingEmail = await this.prisma.user.findFirst({
      where: { email: dto.email } });
    if (existingEmail) throw new ConflictException('Email already registered');

    // Auto-generate password if not provided
    const rawPassword = dto.password || crypto.randomBytes(6).toString('hex'); // 12 chars
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // Get student role
    const studentRole = await this.prisma.role.findFirst({
      where: { name: 'Student' } });

    const { email, password, firstName, lastName, phone, ...studentData } = dto;

    const student = await this.prisma.student.create({
      data: {
        enrollmentNumber: dto.enrollmentNumber,
        rollNumber: dto.rollNumber,
        departmentId: dto.departmentId,
        batchId: dto.batchId,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        nationality: dto.nationality,
        religion: dto.religion,
        category: dto.category,
        permanentAddress: dto.permanentAddress,
        currentAddress: dto.currentAddress,
        city: dto.city,
        state: dto.state,
        pinCode: dto.pinCode,
        medicalConditions: dto.medicalConditions,
        allergies: dto.allergies,
        emergencyContact: dto.emergencyContact,
        emergencyPhone: dto.emergencyPhone,
        admissionDate: dto.admissionDate ? new Date(dto.admissionDate) : undefined,
        admissionYear: dto.admissionYear,
        currentSemester: dto.currentSemester,
        currentYear: dto.currentYear,
        bankName: dto.bankName,
        bankAccountNo: dto.bankAccountNo,
        bankIfsc: dto.bankIfsc,
        bankBranch: dto.bankBranch,
        user: {
          create: {
            email,
            password: hashedPassword,
            firstName,
            lastName,
            phone,
            ...(studentRole && {
              roles: { create: { roleId: studentRole.id } } }) } } } as any,
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } } });

    // Send welcome email
    await this.mailService.sendWelcomeEmail(email, `${firstName} ${lastName}`, rawPassword);

    return student;
  }

  // ─── Find All Students (with filters) ─────────
  async findAll(filters: FilterStudentsDto) {
    const {
      page = 1, limit = 10, search, sortBy = 'createdAt', sortOrder = 'desc',
      departmentId, batchId, status, gender, category, bloodGroup, city, state,
      currentYear, currentSemester, admissionYear } = filters;

    const skip = (page - 1) * limit;

    const where: any = {
      ...(departmentId && { departmentId }),
      ...(batchId && { batchId }),
      ...(status && { status }),
      ...(gender && { gender }),
      ...(category && { category }),
      ...(bloodGroup && { bloodGroup }),
      ...(city && { city }),
      ...(state && { state }),
      ...(currentYear && { currentYear }),
      ...(currentSemester && { currentSemester }),
      ...(admissionYear && { admissionYear }),
      ...(search && {
        OR: [
          { enrollmentNumber: { contains: search, mode: 'insensitive' } },
          { rollNumber: { contains: search, mode: 'insensitive' } },
          { user: { firstName: { contains: search, mode: 'insensitive' } } },
          { user: { lastName: { contains: search, mode: 'insensitive' } } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
        ] }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy: this.buildOrderBy(sortBy, sortOrder),
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatarUrl: true } },
          department: { select: { id: true, name: true, code: true } },
          batch: { select: { id: true, name: true, code: true } } } }),
      this.prisma.student.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  // ─── Find One ─────────────────────────────────
  async findOne(id: string) {
    const student = await this.prisma.student.findFirst({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatarUrl: true } },
        department: true,
        batch: true,
        localGuardian: true,
        parents: {
          include: {
            parent: {
              include: {
                user: { select: { firstName: true, lastName: true, email: true, phone: true } } } } } },
        enrolledCourses: {
          include: { course: { select: { id: true, code: true, name: true } } } } } });

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  // ─── Find by enrollment number ────────────────
  async findByEnrollment(enrollmentNumber: string) {
    const student = await this.prisma.student.findFirst({
      where: { enrollmentNumber },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } } } });
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  // ─── Update ───────────────────────────────────
  async update(id: string, dto: UpdateStudentDto) {
    await this.findOne(id); // Check exists

    const { firstName, lastName, phone, ...studentData } = dto;

    // Update user and student in transaction
    const [user, student] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: (await this.findOne(id)).userId },
        data: { ...(firstName && { firstName }), ...(lastName && { lastName }), ...(phone && { phone }) } }),
      this.prisma.student.update({
        where: { id },
        data: {
          ...studentData,
          ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }),
          ...(dto.admissionDate && { admissionDate: new Date(dto.admissionDate) }) },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          department: true,
          batch: true } }),
    ]);

    return student;
  }

  // ─── Delete ───────────────────────────────────
  async remove(id: string) {
    const student = await this.findOne(id);
    await this.prisma.user.delete({ where: { id: student.userId } }); // Cascades
    return { message: 'Student deleted successfully' };
  }

  // ─── Get Dashboard Stats ──────────────────────
  async getDashboardStats() {
    const [total, active, graduated, suspended] = await Promise.all([
      this.prisma.student.count({ where: {} }),
      this.prisma.student.count({ where: { status: 'ENROLLED' } }),
      this.prisma.student.count({ where: { status: 'GRADUATED' } }),
      this.prisma.student.count({ where: { status: 'SUSPENDED' } }),
    ]);

    return { total, active, graduated, suspended };
  }

  // ─── Private Helpers ──────────────────────────
  private buildOrderBy(sortBy: string, sortOrder: 'asc' | 'desc') {
    const userFields = ['firstName', 'lastName', 'email'];
    if (userFields.includes(sortBy)) {
      return { user: { [sortBy]: sortOrder } };
    }
    return { [sortBy]: sortOrder };
  }
}
