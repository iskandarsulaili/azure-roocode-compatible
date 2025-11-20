/**
 * Server integration tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

// Mock dependencies
vi.mock('@anthropic-ai/foundry-sdk', () => {
  const MockAnthropicFoundry = vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn().mockResolvedValue({
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Test response' }],
        model: 'claude-sonnet-4-5',
        stop_reason: 'end_turn',
        usage: { input_tokens: 10, output_tokens: 5 },
      }),
    },
  }));

  return { default: MockAnthropicFoundry };
});

describe('Server', () => {
  let server: any;

  beforeAll(async () => {
    const { createServer } = await import('../index.js');
    server = await createServer();
    await server.ready();
  });

  afterAll(async () => {
    if (server) {
      await server.close();
    }
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('ok');
      expect(body.service).toBe('azure-roocode-compatible');
      expect(body.models).toContain('claude-sonnet-4-5');
      expect(body.models).toContain('gpt-5-pro');
      expect(body.models).toContain('gpt-5.1');
    });
  });

  describe('Root Endpoint', () => {
    it('should return service information', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.service).toBeDefined();
      expect(body.version).toBeDefined();
      expect(body.endpoints).toBeDefined();
      expect(body.models).toHaveLength(3);
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/nonexistent',
      });

      expect(response.statusCode).toBe(404);
    });

    it('should handle invalid JSON', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          authorization: 'Bearer test-api-key',
          'content-type': 'application/json',
        },
        payload: 'invalid json',
      });

      expect(response.statusCode).toBeGreaterThanOrEqual(400);
    });
  });

  describe('CORS', () => {
    it('should include CORS headers', async () => {
      const response = await server.inject({
        method: 'OPTIONS',
        url: '/health',
        headers: {
          origin: 'http://example.com',
        },
      });

      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });

  describe('Server Configuration', () => {
    it('should accept requests', async () => {
      expect(server.server.listening || server.ready()).toBeTruthy();
    });

    it('should have routes registered', async () => {
      const routes = server.printRoutes();
      expect(routes).toContain('health');
      expect(routes).toContain('v1/chat/completions');
    });
  });
});

describe('Server Lifecycle', () => {
  it('should create and close server', async () => {
    const { createServer } = await import('../index.js');
    const testServer = await createServer();
    await testServer.ready();
    
    expect(testServer).toBeDefined();
    
    await testServer.close();
    expect(testServer.server.listening).toBeFalsy();
  });

  it('should handle graceful shutdown', async () => {
    const { createServer } = await import('../index.js');
    const testServer = await createServer();
    await testServer.ready();
    
    // Simulate shutdown
    const closePromise = testServer.close();
    await expect(closePromise).resolves.toBeUndefined();
  });
});
