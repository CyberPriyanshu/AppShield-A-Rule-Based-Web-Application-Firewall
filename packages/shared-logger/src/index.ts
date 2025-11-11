// @packages/shared-logger/src/index.ts
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom format for structured JSON logs
const structuredJsonFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf((info: any) => {
    const { timestamp, level, message, ...meta } = info;
    return JSON.stringify({
      timestamp,
      level,
      msg: message,
      ...meta
    });
  })
);

// Daily rotation transport
const dailyRotateFileTransport = new DailyRotateFile({
  filename: path.join(logsDir, 'appshield-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  maxSize: '10m',
  maxFiles: '7d',
  format: structuredJsonFormat,
  handleExceptions: true,
  handleRejections: true
});

// Console transport for development
const consoleTransport = new winston.transports.Console({
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf((info: any) => {
      const { timestamp, level, message, request_id, latency_ms, ...meta } = info;
      const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
      const reqId = request_id ? ` [${request_id.slice(0, 8)}]` : '';
      const latency = latency_ms ? ` (${latency_ms}ms)` : '';
      return `${timestamp} ${level}:${reqId}${latency} ${message}${metaStr}`;
    })
  )
});

// Create the main logger instance
const winstonLogger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  transports: [
    dailyRotateFileTransport,
    ...(process.env.NODE_ENV !== 'production' ? [consoleTransport] : [])
  ],
  exitOnError: false
});

// Enhanced logger interface with request context
export interface LogContext {
  request_id?: string;
  latency_ms?: number;
  matched_rules?: string[];
  action?: 'allow' | 'deny' | 'block';
  client_ip?: string;
  method?: string;
  url?: string;
  user_agent?: string;
  rule_id?: string;
  risk_score?: number;
  [key: string]: any;
}

export class StructuredLogger {
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  private log(level: string, message: string, context: LogContext = {}) {
    winstonLogger.log(level, message, {
      service: this.name,
      ...context
    });
  }

  info(message: string, context: LogContext = {}) {
    this.log('info', message, context);
  }

  warn(message: string, context: LogContext = {}) {
    this.log('warn', message, context);
  }

  error(message: string, context: LogContext = {}) {
    this.log('error', message, context);
  }

  debug(message: string, context: LogContext = {}) {
    this.log('debug', message, context);
  }

  // Security-specific logging methods
  securityEvent(message: string, context: LogContext & {
    action: 'allow' | 'deny' | 'block';
    client_ip: string;
    method: string;
    url: string;
  }) {
    this.log('warn', message, {
      event_type: 'security',
      ...context
    });
  }

  accessLog(message: string, context: LogContext & {
    method: string;
    url: string;
    status_code: number;
    latency_ms: number;
    client_ip: string;
  }) {
    this.log('info', message, {
      event_type: 'access',
      ...context
    });
  }

  metricsLog(message: string, context: LogContext) {
    this.log('info', message, {
      event_type: 'metrics',
      ...context
    });
  }
}

// Factory function to create logger instances
export function createLogger(name: string): StructuredLogger {
  return new StructuredLogger(name);
}

// Request ID utility functions
export function generateRequestId(): string {
  return uuidv4();
}

export function extractRequestId(headers: any): string {
  return headers['x-request-id'] || headers['X-Request-ID'] || generateRequestId();
}

// Default logger instance
export const logger = createLogger('appshield');

// Express middleware for request ID injection and latency measurement
export interface RequestWithContext extends Request {
  requestId: string;
  startTime: number;
  logger: StructuredLogger;
}

export function requestLoggerMiddleware(serviceLogger: StructuredLogger) {
  return (req: any, res: any, next: any) => {
    // Inject request ID
    const requestId = extractRequestId(req.headers);
    req.requestId = requestId;
    req.startTime = Date.now();
    req.logger = serviceLogger;

    // Set request ID header
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-ID', requestId);

    // Log request start
    serviceLogger.info('Request started', {
      request_id: requestId,
      method: req.method,
      url: req.url,
      client_ip: req.ip || req.connection?.remoteAddress,
      user_agent: req.headers['user-agent']
    });

    // Capture response finish
    const originalEnd = res.end;
    res.end = function(this: any, ...args: any[]) {
      const latency_ms = Date.now() - req.startTime;
      
      serviceLogger.accessLog('Request completed', {
        request_id: requestId,
        method: req.method,
        url: req.url,
        status_code: res.statusCode,
        latency_ms,
        client_ip: req.ip || req.connection?.remoteAddress,
        user_agent: req.headers['user-agent']
      });

      originalEnd.apply(this, args);
    };

    next();
  };
}

// Export winston logger for direct access if needed
export { winstonLogger };