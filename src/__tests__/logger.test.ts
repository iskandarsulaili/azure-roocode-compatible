/**
 * Logger utility tests
 */

import { describe, it, expect } from 'vitest';

describe('Logger', () => {
  it('should expose info method', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.default.info).toBeInstanceOf(Function);
  });

  it('should expose error method', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.default.error).toBeInstanceOf(Function);
  });

  it('should expose debug method', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.default.debug).toBeInstanceOf(Function);
  });

  it('should expose warn method', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.default.warn).toBeInstanceOf(Function);
  });

  it('should export logRequest function', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.logRequest).toBeInstanceOf(Function);
  });

  it('should export logResponse function', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.logResponse).toBeInstanceOf(Function);
  });

  it('should export logError function', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.logError).toBeInstanceOf(Function);
  });

  it('should export logAzureApiCall function', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.logAzureApiCall).toBeInstanceOf(Function);
  });

  it('should export logTransformation function', async () => {
    const logger = await import('../utils/logger.js');
    expect(logger.logTransformation).toBeInstanceOf(Function);
  });

  it('should call logRequest without errors', async () => {
    const { logRequest } = await import('../utils/logger.js');
    expect(() => logRequest('test-id', 'POST', '/test', 'claude-sonnet-4-5', false)).not.toThrow();
  });

  it('should call logResponse without errors', async () => {
    const { logResponse } = await import('../utils/logger.js');
    expect(() => logResponse('test-id', 200, 1000, 'claude-sonnet-4-5')).not.toThrow();
  });

  it('should call logError without errors', async () => {
    const { logError } = await import('../utils/logger.js');
    const error = new Error('Test error');
    expect(() => logError(error, 'test-id')).not.toThrow();
  });

  it('should call logAzureApiCall without errors', async () => {
    const { logAzureApiCall } = await import('../utils/logger.js');
    expect(() =>
      logAzureApiCall('test-id', 'claude-sonnet-4-5', 'https://test.azure.com', false)
    ).not.toThrow();
  });

  it('should call logTransformation without errors', async () => {
    const { logTransformation } = await import('../utils/logger.js');
    expect(() =>
      logTransformation('test-id', 'test_transform', { test: 'data' })
    ).not.toThrow();
  });
});
