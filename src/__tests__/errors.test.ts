/**
 * Error handling tests
 */

import { describe, it, expect } from 'vitest';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  ModelNotFoundError,
  AzureAPIError,
  toOpenRouterError,
  getStatusCodeFromError,
} from '../utils/errors.js';

describe('Error Handling', () => {
  describe('Custom Error Classes', () => {
    it('should create AuthenticationError with correct properties', () => {
      const error = new AuthenticationError();
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(401);
      expect(error.errorType).toBe('authentication_error');
      expect(error.message).toContain('API key');
    });

    it('should create ValidationError with parameter info', () => {
      const error = new ValidationError('Invalid temperature', 'temperature');
      
      expect(error.statusCode).toBe(400);
      expect(error.errorType).toBe('invalid_request_error');
      expect(error.message).toContain('temperature');
    });

    it('should create ModelNotFoundError with model name', () => {
      const error = new ModelNotFoundError('invalid-model');
      
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('invalid-model');
      expect(error.message).toContain('not supported');
    });

    it('should create AzureAPIError with status code', () => {
      const error = new AzureAPIError('Azure error', 503);
      
      expect(error.statusCode).toBe(503);
      expect(error.azureStatusCode).toBe(503);
      expect(error.message).toContain('Azure error');
    });
  });

  describe('toOpenRouterError', () => {
    it('should convert AppError to OpenRouter format', () => {
      const error = new ValidationError('Test error', 'test_param');
      const result = toOpenRouterError(error);
      
      expect(result.error.message).toBeDefined();
      expect(result.error.type).toBe('invalid_request_error');
      expect(result.error.code).toBeDefined();
    });

    it('should convert generic Error to OpenRouter format', () => {
      const error = new Error('Generic error');
      const result = toOpenRouterError(error);
      
      expect(result.error.message).toContain('Generic error');
      expect(result.error.type).toBe('internal_server_error');
    });

    it('should handle unknown errors', () => {
      const error = { unknown: 'error' };
      const result = toOpenRouterError(error);
      
      expect(result.error.message).toBe('An unknown error occurred');
      expect(result.error.type).toBe('internal_server_error');
    });

    it('should sanitize error messages (remove potential API keys)', () => {
      const error = new Error('Error with key: sk_1234567890abcdef1234567890abcdef');
      const result = toOpenRouterError(error);
      
      expect(result.error.message).toContain('[REDACTED]');
      expect(result.error.message).not.toContain('sk_1234567890');
    });
  });

  describe('getStatusCodeFromError', () => {
    it('should return  correct status code for AppError', () => {
      expect(getStatusCodeFromError(new AuthenticationError())).toBe(401);
      expect(getStatusCodeFromError(new ValidationError('test'))).toBe(400);
      expect(getStatusCodeFromError(new AzureAPIError('test', 503))).toBe(503);
    });

    it('should return 500 for generic errors', () => {
      expect(getStatusCodeFromError(new Error('test'))).toBe(500);
      expect(getStatusCodeFromError({ unknown: 'error' })).toBe(500);
    });
  });
});
