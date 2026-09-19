import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { StockRepository } from './stock.repository';
import { RegisterEntryDto } from './dto/register-entry.dto';
import { RegisterExitDto } from './dto/register-exit.dto';
import { RegisterAdjustmentDto } from './dto/register-adjustment.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class StockService {
  constructor(
    private readonly stockRepository: StockRepository,
    private readonly auditService: AuditService,
  ) {}

  async getCurrentStock(productId: string) {
    const product = await this.stockRepository.findProductWithStock(productId);
    if (!product) {
      throw new NotFoundException(`Produto com id ${productId} não encontrado`);
    }
    return {
      productId: product.id,
      nome: product.nome,
      quantidadeAtual: product.quantidadeAtual,
    };
  }

  getHistory(productId: string) {
    return this.stockRepository.findMovementsByProduct(productId);
  }

  async registerEntry(dto: RegisterEntryDto, userId: string) {
    await this.getCurrentStock(dto.productId);

    const result = await this.stockRepository.registerMovement({
      productId: dto.productId,
      tipo: 'ENTRADA',
      quantidade: dto.quantidade,
      motivo: dto.motivo,
      delta: dto.quantidade,
    });

    this.auditService.record({
      userId,
      acao: 'ENTRADA_STOCK',
      entidade: 'Product',
      entidadeId: dto.productId,
      detalhes: { quantidade: dto.quantidade, motivo: dto.motivo ?? null },
    });

    return result;
  }

  async registerExit(dto: RegisterExitDto, userId: string) {
    const current = await this.getCurrentStock(dto.productId);

    if (current.quantidadeAtual < dto.quantidade) {
      throw new ConflictException(
        `Stock insuficiente. Disponível: ${current.quantidadeAtual}, solicitado: ${dto.quantidade}`,
      );
    }

    const result = await this.stockRepository.registerMovement({
      productId: dto.productId,
      tipo: 'SAIDA',
      quantidade: dto.quantidade,
      motivo: dto.motivo,
      delta: -dto.quantidade,
    });

    this.auditService.record({
      userId,
      acao: 'SAIDA_STOCK',
      entidade: 'Product',
      entidadeId: dto.productId,
      detalhes: { quantidade: dto.quantidade, motivo: dto.motivo ?? null },
    });

    return result;
  }

  async registerAdjustment(dto: RegisterAdjustmentDto, userId: string) {
    const current = await this.getCurrentStock(dto.productId);

    if (dto.quantidade === 0) {
      throw new BadRequestException('A quantidade de ajuste não pode ser zero');
    }

    const novaQuantidade = current.quantidadeAtual + dto.quantidade;
    if (novaQuantidade < 0) {
      throw new ConflictException(
        `Este ajuste deixaria o stock negativo. Disponível: ${current.quantidadeAtual}, ajuste: ${dto.quantidade}`,
      );
    }

    const result = await this.stockRepository.registerMovement({
      productId: dto.productId,
      tipo: 'AJUSTE',
      quantidade: Math.abs(dto.quantidade),
      motivo: dto.motivo,
      delta: dto.quantidade,
    });

    this.auditService.record({
      userId,
      acao: 'AJUSTE_STOCK',
      entidade: 'Product',
      entidadeId: dto.productId,
      detalhes: { quantidade: dto.quantidade, motivo: dto.motivo },
    });

    return result;
  }
}
