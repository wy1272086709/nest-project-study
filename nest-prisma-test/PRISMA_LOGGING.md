# Prisma 日志配置指南

## 概述

本项目已经配置了 Prisma 的文件日志系统，可以将查询和错误信息写入到日志文件中。

## 配置特点

### 1. 自动日志轮转
- 日志文件按日期分割：`logs/prisma/prisma-YYYY-MM-DD.log`
- 自动创建日志目录结构

### 2. 环境感知
- **开发环境** (`NODE_ENV=development`)：记录所有连接和查询日志
- **生产环境** (`NODE_ENV=production`)：只记录连接日志和错误

### 3. 日志格式
```json
{
  "timestamp": "2026-06-13T09:03:46.712Z",
  "level": "INFO",
  "message": "Prisma connected successfully in development mode"
}
```

## 使用方法

### 基本使用

日志系统已经自动集成，无需额外配置。

### 在服务中记录查询

在服务方法中使用 `logQuery` 方法：

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class EmployeeService {
  @Inject(PrismaService)
  private prisma: PrismaService;

  async create(data: any) {
    const start = Date.now();
    
    try {
      const result = await this.prisma.employee.create({
        data,
        select: { id: true },
      });

      // 记录查询
      this.prisma.logQuery(
        'CREATE employee',
        { data },
        Date.now() - start
      );

      return result;
    } catch (error) {
      // 记录错误
      this.prisma.logError(error, 'create employee');
      throw error;
    }
  }
}
```

### 可用的日志方法

1. **`logQuery(query, params?, duration?)`**
   - 记录 SQL 查询
   - 参数：查询语句、参数、执行时间

2. **`logError(error, context?)`**
   - 记录错误信息
   - 参数：错误对象、上下文描述

3. **`logWarn(message, data?)`**
   - 记录警告信息
   - 参数：消息、额外数据

4. **`logInfo(message, data?)`**
   - 记录信息
   - 参数：消息、额外数据

## 日志文件位置

```
/logs/prisma/
├── prisma-2026-06-12.log
├── prisma-2026-06-13.log
└── ...
```

## 环境变量配置

在 `.env` 文件中：

```env
# 生产环境配置
NODE_ENV=production

# 开发环境配置
NODE_ENV=development
```

## 性能考虑

- **生产环境**：不记录查询日志，只记录连接状态和错误
- **开发环境**：记录所有查询，便于调试
- 日志文件会自动清理，不会无限增长

## 高级用法

### 自定义日志格式

可以扩展 `PrismaService` 添加自定义日志格式：

```typescript
private logToFile(level: string, message: string, data?: any) {
  const timestamp = new Date().toISOString();
  // 自定义格式化逻辑
}
```

### 日志轮转配置

可以在构造函数中添加日志轮转逻辑：

```typescript
constructor() {
  // 现有代码...
  
  // 检查是否需要创建新日志文件
  this.checkLogRotation();
}
```

## 注意事项

1. 日志文件可能会变得很大，考虑定期清理或压缩
2. 在高并发环境下，日志写入可能会影响性能
3. 敏感数据（如密码）不会被记录到日志中