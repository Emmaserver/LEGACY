import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    userId: string;
    acao: string;
    entidade: string;
    entidadeId?: string;
    detalhes?: Prisma.InputJsonValue;
  }) {
    return this.prisma.auditLog.create({ data });
  }

  async findAll(skip: number, take: number) {
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip,
        take,
        include: { user: { select: { id: true, nome: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count(),
    ]);

    return { data, total };
  }
}
