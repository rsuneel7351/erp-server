import {
  Injectable,
  NotFoundException,
  BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── List all users ───────────────────────────
  async findAll(filters: PaginationDto) {
    const { page = 1, limit = 10, search, sortBy = 'createdAt', sortOrder = 'desc' } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(search && {
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ] }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatarUrl: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          roles: { include: { role: { select: { id: true, name: true } } } } } }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  // ─── Get single user ──────────────────────────
  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
        student: { select: { id: true, enrollmentNumber: true } },
        faculty: { select: { id: true, employeeId: true } } } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // ─── Update user ──────────────────────────────
  async update(
    id: string,
    dto: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string },
  ) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatarUrl: true, status: true } });
  }

  // ─── Change password ──────────────────────────
  async changePassword(id: string, dto: { currentPassword: string; newPassword: string }) {
    const user = await this.prisma.user.findFirst({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    const valid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id }, data: { password: hashed } });
    return { message: 'Password changed successfully' };
  }

  // ─── Update status ────────────────────────────
  async updateStatus(id: string, status: UserStatus) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, status: true } });
  }

  // ─── Delete user ──────────────────────────────
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.user.delete({ where: { id } });
    return { message: 'User deleted successfully' };
  }

  // ─── Assign role to user ──────────────────────
  async assignRole(userId: string, roleId: string) {
    await this.findOne(userId);
    const role = await this.prisma.role.findFirst({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');

    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId } });
  }

  // ─── Remove role from user ────────────────────
  async removeRole(userId: string, roleId: string) {
    await this.findOne(userId);
    await this.prisma.userRole.deleteMany({ where: { userId, roleId } });
    return { message: 'Role removed from user' };
  }
}
