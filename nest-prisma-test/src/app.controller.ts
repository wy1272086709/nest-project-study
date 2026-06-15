import { Controller, Get, Inject } from '@nestjs/common';
import { AppService } from './app.service';
import { DepartmentService } from './department.service';
import { EmployeeService } from './employee.service';
import { Prisma } from '@prisma/client';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Inject(DepartmentService)
  private departmentService: DepartmentService;

  @Inject(EmployeeService)
  private employeeService: EmployeeService;

  @Get('create')
  async create() {
    const department = await this.departmentService.create({
      name: '技术部',
    });

    await this.employeeService.create({
      name: '张三',
      phone: '13222222222',
      department: {
        connect: {
          id: department.id,
        },
      },
    });

    return 'done';
  }

  @Get('query')
  async query() {
    try {
      const name = '张三';
      const res = await this.employeeService.query(
        Prisma.sql`SELECT e.name AS employeeName, d.name AS departmentName FROM t_employee e JOIN t_department d ON e.departmentId = d.id WHERE e.name = ${name}`,
      );
      // 使用关联查询的例子
      const all = await this.employeeService.fetchAll();
      console.log(all);
      return res;
    } catch (error) {
      console.log(error);
      return {
        code: 500,
        message: '查询失败',
      };
    }
  }
}
