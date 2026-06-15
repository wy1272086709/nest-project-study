import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { Prisma } from '../node_modules/.pnpm/@prisma+client@5.22.0_prisma@5.22.0/node_modules/.prisma/client';

@Injectable()
export class EmployeeService {
  @Inject(PrismaService)
  private prisma: PrismaService;

  async create(data: Prisma.EmployeeCreateInput) {
    const start = Date.now();
    try {
      const result = await this.prisma.employee.create({
        data,
        select: {
          id: true,
        },
      });

      const duration = Date.now() - start;

      // 记录创建操作的查询
      this.prisma.logQuery(
        'CREATE employee',
        { data, select: { id: true } },
        duration
      );

      // 检查是否为慢查询
      if (duration > 100) {
        this.prisma.logSlowQuery(
          'CREATE employee',
          { data, select: { id: true } },
          duration
        );
      }

      return result;
    } catch (error) {
      this.prisma.logError(error, 'create employee');
      throw error;
    }
  }

  async fetchAll() {
    const start = Date.now();
    try {
      // 发了两条SQL语句，一条查询员工，一条查询部门
      const result = await this.prisma.employee.findMany({
        include: {
          department: true,
        },
      });

      const duration = Date.now() - start;

      // 记录查询操作
      this.prisma.logQuery(
        'FETCH all employees with departments',
        { include: { department: true } },
        duration
      );

      // 检查是否为慢查询
      if (duration > 100) {
        this.prisma.logSlowQuery(
          'FETCH all employees with departments',
          { include: { department: true } },
          duration
        );
      }

      return result;
    } catch (error) {
      this.prisma.logError(error, 'fetch all employees');
      throw error;
    }
  }

  async query<T = any>(sql: Prisma.Sql): Promise<T[]> {
    const start = Date.now();
    try {
      const result = await this.prisma.$queryRaw<T[]>(sql);

      const duration = Date.now() - start;

      // 记录原始查询
      this.prisma.logQuery(
        'Raw SQL query',
        { sql: typeof sql === 'string' ? sql : (sql as any).sql },
        duration
      );

      // 检查是否为慢查询
      if (duration > 100) {
        this.prisma.logSlowQuery(
          'Raw SQL query',
          { sql: typeof sql === 'string' ? sql : (sql as any).sql },
          duration
        );
      }

      return result;
    } catch (error) {
      this.prisma.logError(error, 'raw SQL query');
      throw error;
    }
  }

  // 示例：记录性能统计
  async getPerformanceStats() {
    const stats = {
      totalQueries: 10, // 可以从实际统计中获取
      averageDuration: 45,
      slowQueries: 2,
    };

    this.prisma.logPerformanceStats(stats);
    return stats;
  }
}
