/**
 * Error handling utilities and custom error classes
 */

import type { OpenRouterErrorResponse } from '../types/index.js';

/**
 * Base error class for application errors
 */
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public errorType: string = 'internal_server_error',
    public errorCode?: string
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Authentication error (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Invalid or missing API key') {
    super(message, 401, 'authentication_error', 'invalid_api_key');
  }
}

/**
 * Validation error (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, public param?: string) {
    super(message, 400, 'invalid_request_error', 'invalid_parameter');
    if (param) {
      this.errorCode = `invalid_parameter_${param}`;
    }
  }
}

/**
 * Model not found error (400)
 */
export class ModelNotFoundError extends AppError {
  constructor(model: string) {
    super(
      `Model '${model}' is not supported or not configured. Supported models: claude-sonnet-4-5, gpt-5-pro, gpt-5.1`,
      400,
      'invalid_request_error',
      'model_not_found'
    );
  }
}

/**
 * Azure API error (500 or specific status)
 */
export class AzureAPIError extends AppError {
  constructor(
    message: string,
    public azureStatusCode?: number,
    public azureError?: unknown
  ) {
    super(message, azureStatusCode || 500, 'azure_api_error', 'azure_api_failure');
    this.azureError = azureError;
  }
}

/**
 * Configuration error (500)
 */
export class ConfigurationError extends AppError {
  constructor(message: string) {
    super(message, 500, 'configuration_error', 'invalid_configuration');
  }
}

/**
 * Transform error to OpenRouter-compatible error response
 */
export function toOpenRouterError(error: unknown): OpenRouterErrorResponse {
  if (error instanceof AppError) {
    return {
      error: {
        message: sanitizeErrorMessage(error.message),
        type: error.errorType,
        code: error.errorCode,
      },
    };
  }

  if (error instanceof Error) {
    return {
      error: {
        message: sanitizeErrorMessage(error.message),
        type: 'internal_server_error',
        code: 'unknown_error',
      },
    };
  }

  return {
    error: {
      message: 'An unknown error occurred',
      type: 'internal_server_error',
      code: 'unknown_error',
    },
  };
}

/**
 * Sanitize error message to prevent sensitive data leakage
 */
function sanitizeErrorMessage(message: string): string {
  // Remove potential API keys (pattern: alphanumeric strings > 20 chars)
  // Also matches sk- keys specifically
  let sanitized = message.replace(/(sk-[a-zA-Z0-9]{20,})|([a-zA-Z0-9]{30,})/g, '[REDACTED]');

  // Remove URLs with credentials
  sanitized = sanitized.replace(/https?:\/\/[^:]+:[^@]+@/g, 'https://[REDACTED]@');

  return sanitized;
}

/**
 * Get HTTP status code from error
 */
export function getStatusCodeFromError(error: unknown): number {
  if (error instanceof AppError) {
    return error.statusCode;
  }
  
  // Handle Fastify errors which often have statusCode
  if (error && typeof error === 'object' && 'statusCode' in error && typeof (error as any).statusCode === 'number') {
    return (error as any).statusCode;
  }

  return 500;
}

/**
 * Check if error is operational (expected) vs programming error
 */
export function isOperationalError(error: unknown): boolean {
  if (error instanceof AppError) {
    return true;
  }
  // Fastify validation errors are operational
  if (error && typeof error === 'object' && 'validation' in error) {
    return true;
  }
  return false;
}


