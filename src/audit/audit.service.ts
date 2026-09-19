import { Injectable } from '@nestjs/common';
import { AuditRepository } from './audit.repository';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate } from '../common/utils/paginate';
import { Prisma } from '../generated/prisma/client';


@Injectable()
export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

    record(params: {
    userId: string;
    acao: string;
    entidade: string;
    entidadeId?: string;
    detalhes?: Prisma.InputJsonValue;
  }) {

    // Executa em segundo plano — uma falha ao registar auditoria não deve
    // impedir a operação principal de ter sucesso.
    return this.auditRepository.create(params).catch((err) => {
      console.error('Falha ao registar auditoria:', err);
    });
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const { data, total } = await this.auditRepository.findAll(skip, limit);

    return paginate(data, total, page, limit);
  }
}
