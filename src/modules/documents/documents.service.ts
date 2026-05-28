import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { DocumentType } from '@prisma/client';

@Injectable()
export class DocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  async upload(studentId: string, uploadedBy: string, dto: {
    type: DocumentType; title: string; fileUrl: string;
    fileSize?: number; mimeType?: string; expiresAt?: string;
  }) {
    return this.prisma.studentDocument.create({
      data: {
        studentId,
        uploadedBy,
        type: dto.type,
        title: dto.title,
        fileUrl: dto.fileUrl,
        fileSize: dto.fileSize,
        mimeType: dto.mimeType,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined } });
  }

  async findByStudent(studentId: string, filters: PaginationDto & { type?: DocumentType }) {
    const { page = 1, limit = 10, type } = filters;
    const skip = (page - 1) * limit;
    const where: any = { studentId, ...(type && { type }) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.studentDocument.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' } }),
      this.prisma.studentDocument.count({ where }),
    ]);
    return paginate(items, total, page, limit);
  }

  async verify(id: string, verifiedBy: string) {
    const doc = await this.prisma.studentDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    return this.prisma.studentDocument.update({
      where: { id },
      data: { isVerified: true, verifiedBy, verifiedAt: new Date() } });
  }

  async remove(id: string) {
    const doc = await this.prisma.studentDocument.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');
    await this.prisma.studentDocument.delete({ where: { id } });
    return { message: 'Document deleted' };
  }
}
