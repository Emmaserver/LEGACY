import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { MeController } from './me.controller';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';

@Module({
  controllers: [UsersController, MeController],
  providers: [UsersService, UsersRepository],
})
export class UsersModule {}

