import { SalesQueryDto } from './dto/sales-query.dto';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { SalesRepository } from './sales.repository';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RegisterPaymentDto } from './dto/register-payment.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate } from '../common/utils/paginate';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SalesService {
  constructor(
    private readonly salesRepository: SalesRepository,
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(query: SalesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const { data, total } = await this.salesRepository.findAll(skip, limit, {
      filtro: query.filtro,
      search: query.search,
    });
    return paginate(data, total, page, limit);
  }

  async findById(id: string) {
    const sale = await this.salesRepository.findById(id);
    if (!sale) {
      throw new NotFoundException(`Venda com id ${id} não encontrada`);
    }
    return sale;
  }

  async create(dto: CreateSaleDto, userId: string) {
    const valorPago = dto.valorPago ?? 0;

    const produtos = await this.prisma.product.findMany({
      where: { id: { in: dto.itens.map((i) => i.productId) } },
    });

    for (const item of dto.itens) {
      const produto = produtos.find((p) => p.id === item.productId);
      if (!produto) {
        throw new NotFoundException(
          `Produto com id ${item.productId} não encontrado`,
        );
      }
    }

    const valorTotalEstimado = dto.itens.reduce((soma, item) => {
      const produto = produtos.find((p) => p.id === item.productId)!;
      return soma + Number(produto.precoVenda) * item.quantidade;
    }, 0);

    const ficaraPago = valorPago >= valorTotalEstimado;

    let client = null;
    if (dto.clientId) {
      client = await this.prisma.client.findUnique({
        where: { id: dto.clientId },
      });
      if (!client) {
        throw new NotFoundException(
          `Cliente com id ${dto.clientId} não encontrado`,
        );
      }

      if (!ficaraPago && !client.permiteFiado) {
        throw new ForbiddenException(
          'Este cliente não tem permissão para pagamento pendente ou parcial (fiado)',
        );
      }
    } else if (!ficaraPago) {
      throw new BadRequestException(
        'Venda sem cliente identificado deve ser paga por completo no ato',
      );
    }

    const sale = await this.salesRepository.createSale({
      clientId: dto.clientId,
      itens: dto.itens,
      valorPagoInicial: valorPago,
    });

    this.auditService.record({
      userId,
      acao: 'CRIAR_VENDA',
      entidade: 'Sale',
      entidadeId: sale.id,
      detalhes: { valorTotal: Number(sale.valorTotal), clientId: dto.clientId ?? null },
    });

    return sale;
  }

  async registerPayment(saleId: string, dto: RegisterPaymentDto, userId: string) {
    const sale = await this.findById(saleId);

    if (sale.estado === 'CANCELADA') {
      throw new BadRequestException(
        'Não é possível registar pagamento numa venda cancelada',
      );
    }

    if (sale.estadoPagamento === 'PAGO') {
      throw new BadRequestException('Esta venda já está totalmente paga');
    }

    const updated = await this.salesRepository.registerPayment(saleId, dto.valor);

    this.auditService.record({
      userId,
      acao: 'REGISTRAR_PAGAMENTO',
      entidade: 'Sale',
      entidadeId: saleId,
      detalhes: { valor: dto.valor },
    });

    return updated;
  }

  async cancel(id: string, userId: string) {
    await this.findById(id);
    const cancelled = await this.salesRepository.cancelSale(id);

    this.auditService.record({
      userId,
      acao: 'CANCELAR_VENDA',
      entidade: 'Sale',
      entidadeId: id,
    });

    return cancelled;
  }
}
