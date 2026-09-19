import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProductsModule } from './products/products.module';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './categories/categories.module';
import { ClientsModule } from './clients/clients.module';
import { StockModule } from './stock/stock.module';
import { SalesModule } from './sales/sales.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { AuditModule } from './audit/audit.module';

@Module({
  imports: [PrismaModule, ProductsModule, CategoriesModule, ClientsModule, StockModule, SalesModule, AuthModule, UsersModule, DashboardModule, ReportsModule, AuditModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
