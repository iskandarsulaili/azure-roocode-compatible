/**
 * Logging utility with verbose logging support
 */

import pino from 'pino';
import { config } from '../config/index.js';

/**
 * Create logger instance with configuration from environment
 */
const logger = pino({
  level: config.server.logLevel,
  transport:
    config.server.env === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            ignore: 'pid,hostname',
            translateTime: 'SYS:standard',
          },
        }
      : undefined,
  formatters: {
    level: (label: string) => {
      return { level: label };
    },
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-api-key"]',
      'apiKey',
      'api_key',
      '*.apiKey',
      '*.api_key',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    req: (req: any) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      headers: req.headers,
    }),
    res: (res: any) => ({
      statusCode: res.statusCode,
    }),
    err: pino.stdSerializers.err,
  },
});

/**
 * Create child logger with request context
 */
export function createRequestLogger(requestId: string, model?: string) {
  return logger.child({
    requestId,
    model,
  });
}

/**
 * Log request details (with sanitization)
 */
export function logRequest(
  requestId: string,
  method: string,
  url: string,
  model?: string,
  streaming?: boolean
) {
  logger.info({
    requestId,
    method,
    url,
    model,
    streaming,
    type: 'request',
  });
}

/**
 * Log response details
 */
export function logResponse(
  requestId: string,
  statusCode: number,
  durationMs: number,
  model?: string
) {
  logger.info({
    requestId,
    statusCode,
    durationMs,
    model,
    type: 'response',
  });
}

/**
 * Log error with full stack trace
 */
export function logError(error: Error, requestId?: string, context?: Record<string, unknown>) {
  logger.error({
    requestId,
    error: {
      message: error.message,
      stack: error.stack,
      name: error.name,
    },
    context,
    type: 'error',
  });
}

/**
 * Log Azure API call
 */
export function logAzureApiCall(
  requestId: string,
  model: string,
  endpoint: string,
  streaming: boolean
) {
  logger.debug({
    requestId,
    model,
    endpoint,
    streaming,
    type: 'azure_api_call',
  });
}

/**
 * Log transformation
 */
export function logTransformation(
  requestId: string,
  transformationType: string,
  details?: Record<string, unknown>
) {
  logger.debug({
    requestId,
    transformationType,
    details,
    type: 'transformation',
  });
}

export default logger;
