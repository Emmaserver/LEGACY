import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { paginate } from '../common/utils/paginate';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateUserDto, currentUserId: string) {
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const newUser = await this.usersRepository.create({
      nome: dto.nome,
      email: dto.email,
      passwordHash,
      papel: dto.papel,
    });

    this.auditService.record({
      userId: currentUserId,
      acao: 'CRIAR_UTILIZADOR',
      entidade: 'User',
      entidadeId: newUser.id,
      detalhes: { email: newUser.email, papel: newUser.papel },
    });

    return newUser;
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const skip = (page - 1) * limit;

    const { data, total } = await this.usersRepository.findAll(skip, limit);

    return paginate(data, total, page, limit);
  }

  async deactivate(id: string, currentUserId: string) {
    const updated = await this.usersRepository.deactivate(id);

    this.auditService.record({
      userId: currentUserId,
      acao: 'DESATIVAR_UTILIZADOR',
      entidade: 'User',
      entidadeId: id,
    });

    return updated;
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersRepository.findByIdWithHash(userId);
    if (!user) throw new NotFoundException('Utilizador não encontrado');

    const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestException('Password atual incorreta');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('A nova password tem de ser diferente da atual');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.usersRepository.updatePassword(userId, passwordHash);

    this.auditService.record({
      userId,
      acao: 'ALTERAR_PASSWORD',
      entidade: 'User',
      entidadeId: userId,
    });
    
    return { message: 'Password alterada com sucesso' };
  }
}