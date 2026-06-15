import * as fs from 'fs';
import * as path from 'path';
import * as moment from 'moment';

// 简单的日志配置接口
interface LogConfig {
  logDir: string;
  isProduction: boolean;
  maxFileSize: string;
  maxFiles: number;
  levels: string[];
}

// 日志级别
enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

// 日志条目
interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: any;
}

// 增强的日志记录器
export class PrismaLogger {
  private config: LogConfig;
  private currentLogFile: string;
  private logBuffer: LogEntry[] = [];
  private lastFlushTime = 0;
  private flushInterval = 1000; // 1秒刷新一次

  constructor(config: LogConfig) {
    this.config = config;
    this.ensureLogDirectory();
    this.currentLogFile = this.getLogFileName();
  }

  private ensureLogDirectory() {
    if (!fs.existsSync(this.config.logDir)) {
      fs.mkdirSync(this.config.logDir, { recursive: true });
    }
  }

  private getLogFileName(): string {
    const date = moment().format('YYYY-MM-DD');
    return path.join(this.config.logDir, `prisma-${date}.log`);
  }

  private shouldLog(level: LogLevel): boolean {
    if (this.config.isProduction && level === LogLevel.DEBUG) {
      return false;
    }
    return this.config.levels.includes(level);
  }

  private formatLogEntry(entry: LogEntry): string {
    const formatted = {
      timestamp: entry.timestamp,
      level: entry.level,
      message: entry.message,
      ...(entry.data && { data: entry.data }),
    };
    return JSON.stringify(formatted, null, 2) + '\n\n';
  }

  private log(level: LogLevel, message: string, data?: any) {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };

    // 添加到缓冲区
    this.logBuffer.push(entry);

    // 检查是否需要刷新
    const now = Date.now();
    if (
      this.logBuffer.length >= 10 ||
      now - this.lastFlushTime >= this.flushInterval
    ) {
      this.flush();
    }
  }

  private flush() {
    if (this.logBuffer.length === 0) return;

    // 检查是否需要创建新的日志文件（日期变更）
    const newLogFile = this.getLogFileName();
    if (newLogFile !== this.currentLogFile) {
      this.currentLogFile = newLogFile;
    }

    try {
      const logContent = this.logBuffer
        .map((entry) => this.formatLogEntry(entry))
        .join('');
      fs.appendFileSync(this.currentLogFile, logContent, 'utf8');
      this.logBuffer = [];
      this.lastFlushTime = Date.now();
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  // 公开的日志方法
  debug(message: string, data?: any) {
    this.log(LogLevel.DEBUG, message, data);
  }

  info(message: string, data?: any) {
    this.log(LogLevel.INFO, message, data);
  }

  warn(message: string, data?: any) {
    this.log(LogLevel.WARN, message, data);
  }

  error(message: string, data?: any) {
    this.log(LogLevel.ERROR, message, data);
  }

  // 创建单独的错误日志文件
  errorToFile(message: string, data?: any) {
    if (this.config.isProduction) {
      const errorLogFile = path.join(
        this.config.logDir,
        `prisma-error-${moment().format('YYYY-MM-DD')}.log`,
      );
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.ERROR,
        message,
        data,
      };
      fs.appendFileSync(errorLogFile, this.formatLogEntry(entry), 'utf8');
    }
  }

  // 记录慢查询
  logSlowQuery(
    query: string,
    params?: any,
    duration?: number,
    threshold: number = 100,
  ) {
    if (this.config.isProduction) return;

    const actualDuration = duration || 0;
    if (actualDuration <= threshold) return;

    this.warn('Slow query detected', {
      query,
      params,
      duration: `${actualDuration}ms`,
      threshold: `${threshold}ms`,
    });
  }

  // 记录性能统计
  logPerformanceStats(stats: {
    totalQueries: number;
    averageDuration: number;
    slowQueries: number;
    timestamp?: string;
  }) {
    this.info('Performance statistics', {
      ...stats,
      timestamp: stats.timestamp || new Date().toISOString(),
    });
  }

  // 获取日志文件列表
  getLogFiles(): string[] {
    if (!fs.existsSync(this.config.logDir)) {
      return [];
    }

    return fs
      .readdirSync(this.config.logDir)
      .filter((file) => file.startsWith('prisma-') && file.endsWith('.log'))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, this.config.maxFiles);
  }

  // 清理旧的日志文件
  cleanup() {
    const logFiles = this.getLogFiles();
    const filesToDelete = logFiles.slice(this.config.maxFiles);

    filesToDelete.forEach((file) => {
      const filePath = path.join(this.config.logDir, file);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });
  }

  // 应用关闭时确保所有日志都已写入
  destroy() {
    this.flush();
  }
}