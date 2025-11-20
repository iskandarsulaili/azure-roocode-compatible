/**
 * Authentication middleware tests
 */

import { describe, it, expect, beforeAll } from 'vitest';

describe('Authentication Middleware', () => {
  let authMiddleware: any;
  let AuthenticationError: any;

  beforeAll(async () => {
    const authModule = await import('../middleware/auth.js');
    const errorsModule = await import('../utils/errors.js');

    authMiddleware = authModule.authMiddleware;
    AuthenticationError = errorsModule.AuthenticationError;
  });

  it('should throw AuthenticationError when authorization header is missing', async () => {
    const mockRequest = {
      headers: {},
      id: 'test-req-1',
      ip: '127.0.0.1',
    };

    await expect(authMiddleware(mockRequest)).rejects.toThrow(AuthenticationError);
  });

  it('should throw AuthenticationError when authorization header is invalid', async () => {
    const mockRequest = {
      headers: {
        authorization: 'InvalidFormat',
      },
      id: 'test-req-2',
      ip: '127.0.0.1',
    };

    await expect(authMiddleware(mockRequest)).rejects.toThrow(AuthenticationError);
  });

  it('should throw AuthenticationError when API key is wrong', async () => {
    const mockRequest = {
      headers: {
        authorization: 'Bearer wrong-api-key',
      },
      id: 'test-req-3',
      ip: '127.0.0.1',
    };

    await expect(authMiddleware(mockRequest)).rejects.toThrow(AuthenticationError);
  });

  it('should not throw when API key is correct', async () => {
    const mockRequest = {
      headers: {
        authorization: 'Bearer test-api-key',
      },
      id: 'test-req-4',
      ip: '127.0.0.1',
    };

    await expect(authMiddleware(mockRequest)).resolves.toBeUndefined();
  });

  it('should handle Bearer token with extra spaces', async () => {
    const mockRequest = {
      headers: {
        authorization: 'Bearer  test-api-key',
      },
      id: 'test-req-5',
      ip: '127.0.0.1',
    };

    // This should fail because we only take the first part after 'Bearer'
    await expect(authMiddleware(mockRequest)).rejects.toThrow();
  });

  it('should be case sensitive for Bearer keyword', async () => {
    const mockRequest = {
      headers: {
        authorization: 'bearer test-api-key',
      },
      id: 'test-req-6',
      ip: '127.0.0.1',
    };

    // Should fail because 'bearer' is lowercase
    await expect(authMiddleware(mockRequest)).rejects.toThrow(AuthenticationError);
  });
});
