import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class SalesQueryDto extends PaginationDto {
  // TODAS: todas as vendas. DIVIDAS: vendas ativas com pagamento PENDENTE ou PARCIAL.
  @IsOptional()
  @IsIn(['TODAS', 'DIVIDAS'])
  filtro?: 'TODAS' | 'DIVIDAS';

  // Pesquisa pelo nome do cliente
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
