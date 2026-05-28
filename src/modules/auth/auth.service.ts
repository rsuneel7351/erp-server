import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  // ─── Login ───────────────────────────────────
  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } } 
              } 
            } 
          } 
        } 
      } 
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (user.status === 'SUSPENDED') throw new UnauthorizedException('Account suspended');
    if (user.status === 'INACTIVE') throw new UnauthorizedException('Account inactive');

    const passwordValid = await bcrypt.compare(dto.password, user.password);
    if (!passwordValid) throw new UnauthorizedException('Invalid credentials');

    // Extract roles & permissions
    const roles = user.roles.map((ur) => ur.role.name);
    const permissions = [
      ...new Set(
        user.roles.flatMap((ur) =>
          ur.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
        ),
      ),
    ];

    const tokens = await this.generateTokens(user.id, roles, permissions);

    // Store refresh token hash
    await this.storeRefreshToken(user.id, tokens.refreshToken, ipAddress, userAgent);

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() } });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        roles,
        permissions 
      },
      ...tokens 
    };
  }

  // ─── Register (creates super-admin user) ────────
  async register(dto: RegisterDto) {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create super-admin role, and user in a transaction
    const result = await this.prisma.$transaction(async (tx) => {

      // Create system permissions
      const systemPermissions = this.getSystemPermissions();
      const createdPermissions = await Promise.all(
        systemPermissions.map((perm) =>
          tx.permission.upsert({
            where: { module_action: { module: perm.module, action: perm.action } },
            update: {},
            create: perm 
          }),
        ),
      );

      // Create Super Admin role with all permissions
      const superAdminRole = await tx.role.create({
        data: {
          name: 'Super Admin',
          description: 'Full system access',
          isSystem: true,
          permissions: {
            create: createdPermissions.map((p) => ({ permissionId: p.id })) 
          } 
        } 
      });

      // Create default roles
      await tx.role.createMany({
        data: [
          { name: 'Admin', description: 'Administrator', isSystem: true },
          { name: 'Faculty', description: 'Teaching staff', isSystem: true },
          { name: 'Student', description: 'Enrolled students', isSystem: true },
          { name: 'Parent', description: 'Student parent/guardian', isSystem: true },
          { name: 'Accounts Team', description: 'Finance & accounts', isSystem: true },
        ] 
      });

      const [firstName, ...lastNameParts] = dto.name.trim().split(' ');
      const lastName = lastNameParts.join(' ') || '';

      const user = await tx.user.create({
        data: {
          email: dto.email,
          password: hashedPassword,
          firstName,
          lastName,
          roles: { create: { roleId: superAdminRole.id } } 
        } 
      });

      return { user, superAdminRole };
    });

    return {
      message: 'System initialized successfully',
      userId: result.user.id 
    };
  }

  // ─── Refresh Token ────────────────────────────
  async refreshToken(dto: RefreshTokenDto) {
    let payload: any;
    try {
      payload = this.jwt.verify(dto.refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.hashToken(dto.refreshToken);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        userId: payload.sub,
        tokenHash,
        revokedAt: null,
        expiresAt: { gte: new Date() } },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: { permissions: { include: { permission: true } } } } } } } } } });

    if (!storedToken) throw new UnauthorizedException('Refresh token revoked or expired');

    const { user } = storedToken;
    const roles = user.roles.map((ur) => ur.role.name);
    const permissions = [
      ...new Set(
        user.roles.flatMap((ur) =>
          ur.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
        ),
      ),
    ];

    // Rotate refresh token
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() } });

    const tokens = await this.generateTokens(user.id, roles, permissions);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  // ─── Logout ───────────────────────────────────
  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { userId, tokenHash, revokedAt: null },
        data: { revokedAt: new Date() } });
    } else {
      // Revoke all refresh tokens for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() } });
    }
    return { message: 'Logged out successfully' };
  }

  // ─── Get Current User ─────────────────────────
  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
        student: { select: { id: true, enrollmentNumber: true, photoUrl: true } },
        faculty: { select: { id: true, employeeId: true, photoUrl: true } } 
      } 
    });

    if (!user) throw new NotFoundException('User not found');

    const roles = user.roles.map((ur) => ur.role.name);
    const permissions = [
      ...new Set(
        user.roles.flatMap((ur) =>
          ur.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
        ),
      ),
    ];

    const { password: _, ...userWithoutPassword } = user;
    return { ...userWithoutPassword, roles, permissions };
  }

  // ─── Private Helpers ──────────────────────────
  private async generateTokens(
    userId: string,
    roles: string[],
    permissions: string[],
  ) {
    const payload = { sub: userId, roles };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m') as any }),
      this.jwt.signAsync(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d') as any }),
    ]);

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(
    userId: string,
    token: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, ipAddress, deviceInfo: userAgent, expiresAt } });
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private getSystemPermissions() {
    const modules = [
      'users', 'roles', 'students', 'faculty', 'attendance',
      'courses', 'lms', 'examination', 'fees', 'timetable', 'leave',
      'complaints', 'notifications', 'documents', 'feedback', 'blogs', 'reports', 'audit',
    ];
    const actions = ['create', 'read', 'update', 'delete', 'export'];
    return modules.flatMap((module) =>
      actions.map((action) => ({ module, action, description: `${action} ${module}` })),
    );
  }
}
