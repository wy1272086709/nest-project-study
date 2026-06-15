import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaLogger } from './prisma-logger';
import * as path from 'path';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private logger: PrismaLogger;
  private isProduction: boolean;

  constructor() {
    // 先调用 super()
    super({
      log: [
        {
          emit: 'stdout',
          level: process.env.NODE_ENV === 'production' ? 'error' : 'info',
        },
      ],
    });

    // 初始化日志配置
    this.isProduction = process.env.NODE_ENV === 'production';

    // 创建日志记录器
    this.logger = new PrismaLogger({
      logDir: path.join(process.cwd(), 'logs', 'prisma'),
      isProduction: this.isProduction,
      maxFileSize: '20m',
      maxFiles: 14,
      levels: ['ERROR', 'WARN', 'INFO', 'DEBUG'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();

      // 记录连接成功
      if (this.isProduction) {
        this.logger.info('Prisma connected successfully in production mode');
      } else {
        this.logger.info('Prisma connected successfully in development mode');
        this.logger.info('Prisma logging: Development mode - SQL queries will be logged');
      }
    } catch (error) {
      // 记录连接失败
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error('Failed to connect to Prisma', { error: errorMessage });
      this.logger.errorToFile('Failed to connect to Prisma', { error: errorMessage });
      throw error;
    }
  }

  onModuleDestroy() {
    // 在模块销毁时确保所有日志都已写入
    this.logger.destroy();
  }

  /**
   * 记录查询到日志
   * @param query SQL查询语句
   * @param params 查询参数
   * @param duration 执行时间（毫秒）
   */
  logQuery(query: string, params?: any, duration?: number) {
    if (this.isProduction) return;

    this.logger.debug('Query executed', {
      query,
      params,
      duration: duration ? `${duration}ms` : undefined,
    });
  }

  /**
   * 记录错误到日志
   * @param error 错误对象
   * @param context 上下文信息
   */
  logError(error: any, context?: string) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const logData = {
      error: errorMessage,
      context,
      stack: error instanceof Error ? error.stack : undefined,
    };

    this.logger.error('Prisma error', logData);
    this.logger.errorToFile(`Prisma error${context ? ` in ${context}` : ''}`, logData);
  }

  /**
   * 记录警告到日志
   * @param message 警告消息
   * @param data 额外数据
   */
  logWarn(message: string, data?: any) {
    this.logger.warn(message, data);
  }

  /**
   * 记录信息到日志
   * @param message 信息消息
   * @param data 额外数据
   */
  logInfo(message: string, data?: any) {
    this.logger.info(message, data);
  }

  /**
   * 获取日志记录器实例
   */
  getLogger(): PrismaLogger {
    return this.logger;
  }

  /**
   * 记录慢查询（仅开发环境）
   * @param query SQL查询语句
   * @param params 查询参数
   * @param duration 执行时间（毫秒）
   * @param threshold 慢查询阈值（毫秒），默认100ms
   */
  logSlowQuery(query: string, params?: any, duration?: number, threshold: number = 100) {
    this.logger.logSlowQuery(query, params, duration, threshold);
  }

  /**
   * 记录性能统计
   */
  logPerformanceStats(stats: {
    totalQueries: number;
    averageDuration: number;
    slowQueries: number;
    timestamp?: string;
  }) {
    this.logger.logPerformanceStats(stats);
  }

  /**
   * 获取日志文件列表
   */
  getLogFiles(): string[] {
    return this.logger.getLogFiles();
  }

  /**
   * 清理旧的日志文件
   */
  cleanupLogs(): void {
    this.logger.cleanup();
  }
}