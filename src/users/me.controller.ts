import { Body, Controller, Patch } from '@nestjs/common';
import { UsersService } from './users.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('users/me')
export class MeController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('password')
  changePassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.usersService.changePassword(user.id, dto);
  }
}
