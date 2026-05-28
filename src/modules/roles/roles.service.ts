import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  // ─── Get All Roles ────────────────────────────
  async findAll(filters: PaginationDto) {
    const { page = 1, limit = 10, search } = filters;
    const skip = (page - 1) * limit;
    const where: any = {
      ...(search && { name: { contains: search, mode: 'insensitive' } }) };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.role.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          permissions: { include: { permission: true } },
          _count: { select: { users: true } } } }),
      this.prisma.role.count({ where }),
    ]);

    return paginate(items, total, page, limit);
  }

  // ─── Create Role ──────────────────────────────
  async create(dto: { name: string; description?: string; permissionIds?: string[] }) {
    const existing = await this.prisma.role.findFirst({ where: { name: dto.name } });
    if (existing) throw new ConflictException('Role name already exists');

    return this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        isSystem: false,
        ...(dto.permissionIds?.length && {
          permissions: { create: dto.permissionIds.map((id) => ({ permissionId: id })) } }) },
      include: { permissions: { include: { permission: true } } } });
  }

  // ─── Get One Role ─────────────────────────────
  async findOne(id: string) {
    const role = await this.prisma.role.findFirst({
      where: { id },
      include: { permissions: { include: { permission: true } } } });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  // ─── Update Role ──────────────────────────────
  async update(id: string, dto: { name?: string; description?: string; permissionIds?: string[] }) {
    const role = await this.findOne(id);
    if (role.isSystem && dto.name && dto.name !== role.name) {
      throw new BadRequestException('Cannot rename system roles');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.permissionIds !== undefined) {
        // Replace all permissions
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        if (dto.permissionIds.length > 0) {
          await tx.rolePermission.createMany({
            data: dto.permissionIds.map((permissionId) => ({ roleId: id, permissionId })) });
        }
      }

      return tx.role.update({
        where: { id },
        data: {
          ...(dto.name && { name: dto.name }),
          ...(dto.description !== undefined && { description: dto.description }) },
        include: { permissions: { include: { permission: true } } } });
    });
  }

  // ─── Delete Role ──────────────────────────────
  async remove(id: string) {
    const role = await this.findOne(id);
    if (role.isSystem) throw new BadRequestException('System roles cannot be deleted');
    await this.prisma.role.delete({ where: { id } });
    return { message: 'Role deleted' };
  }

  // ─── Get All Permissions ──────────────────────
  async getAllPermissions() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { action: 'asc' }] });

    // Group by module
    const grouped: Record<string, any[]> = {};
    for (const perm of permissions) {
      if (!grouped[perm.module]) grouped[perm.module] = [];
      grouped[perm.module].push(perm);
    }

    return grouped;
  }

  // ─── Assign Role to User ──────────────────────
  async assignRoleToUser(userId: string, roleId: string) {
    return this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId } },
      update: {},
      create: { userId, roleId } });
  }

  // ─── Remove Role from User ────────────────────
  async removeRoleFromUser(userId: string, roleId: string) {
    await this.prisma.userRole.delete({
      where: { userId_roleId: { userId, roleId } } });
    return { message: 'Role removed from user' };
  }
}
