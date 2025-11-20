import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

// Mock config before any imports
vi.mock('../config/index.js', () => ({
  config: {
    server: {
      port: 3000,
      env: 'test' as const,
      middlewareApiKey: 'test-key',
      logLevel: 'silent' as const,
    },
    claude: {
      endpoint: 'https://test-endpoint.azure.com',
      apiKey: 'test-api-key',
      deployment: 'test-deployment',
      apiVersion: '2023-12-01',
      defaults: {
        temperature: 1.0,
        topP: 1.0,
        topK: 40,
        maxTokens: 4096,
      },
    },
    gpt5Pro: {
      endpoint: 'https://test-endpoint.openai.azure.com',
      apiKey: 'test-api-key',
      defaults: {
        temperature: 1.0,
        topP: 1.0,
        maxCompletionTokens: 4096,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        reasoningEffort: 'medium' as const,
      },
    },
    gpt51: {
      endpoint: 'https://test-endpoint.openai.azure.com',
      apiKey: 'test-api-key',
      deployment: 'gpt-5-1',
      apiVersion: '2024-08-01-preview',
      defaults: {
        temperature: 1.0,
        topP: 1.0,
        maxCompletionTokens: 16384,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        reasoningEffort: 'medium' as const,
      },
    },
  },
}));

import { createServer } from '../index.js';
import type { FastifyInstance } from 'fastify';

describe('E2E: Full Workflow Tests', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await createServer();
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  describe('Complete Request-Response Cycle', () => {
    it('should handle end-to-end Claude request with streaming', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'claude-sonnet-4-5',
          messages: [
            { role: 'user', content: 'Hello, please respond with "Test successful"' }
          ],
          stream: true,
          max_tokens: 100,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/event-stream');
      
      const chunks = response.body.split('\n\n');
      expect(chunks.length).toBeGreaterThan(0);
      
      // Verify at least one data chunk exists
      const dataChunks = chunks.filter((chunk: string) => chunk.startsWith('data: '));
      expect(dataChunks.length).toBeGreaterThan(0);
      
      // Verify [DONE] signal
      expect(response.body).toContain('data: [DONE]');
    });

    it('should handle end-to-end GPT-5-Pro request with streaming', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'gpt-5-pro',
          messages: [
            { role: 'user', content: 'Respond with just the word "Success"' }
          ],
          stream: true,
          max_tokens: 50,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/event-stream');
      
      const chunks = response.body.split('\n\n');
      expect(chunks.length).toBeGreaterThan(0);
      
      // Verify streaming format
      const dataChunks = chunks.filter((chunk: string) => chunk.startsWith('data: '));
      expect(dataChunks.length).toBeGreaterThan(0);
      
      // Verify [DONE] signal
      expect(response.body).toContain('data: [DONE]');
    });

    it('should handle end-to-end GPT-5.1 request without streaming', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'gpt-5.1',
          messages: [
            { role: 'user', content: 'Say "OK"' }
          ],
          stream: false,
          max_tokens: 50,
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('application/json');
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('id');
      expect(body).toHaveProperty('object', 'chat.completion');
      expect(body).toHaveProperty('model', 'gpt-5.1');
      expect(body).toHaveProperty('choices');
      expect(Array.isArray(body.choices)).toBe(true);
      expect(body.choices.length).toBeGreaterThan(0);
      expect(body.choices[0]).toHaveProperty('message');
      expect(body.choices[0].message).toHaveProperty('role', 'assistant');
      expect(body.choices[0].message).toHaveProperty('content');
    });

    it('should handle multiple concurrent requests', async () => {
      const requests = [
        server.inject({
          method: 'POST',
          url: '/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
          },
          payload: {
            model: 'gpt-5-pro',
            messages: [{ role: 'user', content: 'Test 1' }],
            stream: false,
            max_tokens: 50,
          },
        }),
        server.inject({
          method: 'POST',
          url: '/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
          },
          payload: {
            model: 'claude-sonnet-4-5',
            messages: [{ role: 'user', content: 'Test 2' }],
            stream: false,
            max_tokens: 50,
          },
        }),
        server.inject({
          method: 'POST',
          url: '/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
          },
          payload: {
            model: 'gpt-5.1',
            messages: [{ role: 'user', content: 'Test 3' }],
            stream: false,
            max_tokens: 50,
          },
        }),
      ];

      const responses = await Promise.all(requests);

      // All should succeed
      responses.forEach((response) => {
        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('id');
        expect(body).toHaveProperty('choices');
      });
    });

    it('should properly handle errors and return meaningful messages', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer invalid-key',
        },
        payload: {
          model: 'gpt-5-pro',
          messages: [{ role: 'user', content: 'Test' }],
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error');
      expect(body.error).toHaveProperty('message');
      expect(body.error.message).toContain('Invalid API key');
    });

    it('should validate request payload correctly', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'gpt-5-pro',
          // Missing required 'messages' field
          max_tokens: 100,
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error');
    });

    it('should handle unsupported model correctly', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'unsupported-model',
          messages: [{ role: 'user', content: 'Test' }],
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error');
      expect(body.error.message).toContain('not supported');
    });

    it('should include request IDs in responses', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'gpt-5-pro',
          messages: [{ role: 'user', content: 'Test' }],
          stream: false,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('requestId');
      expect(typeof body.requestId).toBe('string');
      expect(body.requestId).toMatch(/^req-/);
    });

    it('should handle optional parameters correctly', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
        },
        payload: {
          model: 'gpt-5-pro',
          messages: [{ role: 'user', content: 'Test' }],
          temperature: 0.7,
          top_p: 0.9,
          frequency_penalty: 0.5,
          presence_penalty: 0.3,
          max_tokens: 150,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('choices');
    });
  });

  describe('Health and Status Endpoints', () => {
    it('should return health status', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('status', 'ok');
    });

    it('should return root information', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('name');
      expect(body).toHaveProperty('version');
    });
  });

  describe('CORS and Headers', () => {
    it('should include CORS headers', async () => {
      const response = await server.inject({
        method: 'OPTIONS',
        url: '/v1/chat/completions',
        headers: {
          'Origin': 'http://localhost:3000',
          'Access-Control-Request-Method': 'POST',
        },
      });

      expect(response.statusCode).toBe(204);
      expect(response.headers).toHaveProperty('access-control-allow-origin');
      expect(response.headers).toHaveProperty('access-control-allow-methods');
    });
  });

  describe('Performance and Load', () => {
    it('should handle rapid successive requests', async () => {
      const iterations = 10;
      const startTime = Date.now();

      const promises = Array.from({ length: iterations }, () =>
        server.inject({
          method: 'POST',
          url: '/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MIDDLEWARE_API_KEY || 'test-key'}`,
          },
          payload: {
            model: 'gpt-5-pro',
            messages: [{ role: 'user', content: 'Quick test' }],
            stream: false,
            max_tokens: 10,
          },
        })
      );

      const responses = await Promise.all(promises);
      const endTime = Date.now();
      const duration = endTime - startTime;

      // All should succeed
      responses.forEach((response) => {
        expect(response.statusCode).toBe(200);
      });

      // Should complete in reasonable time (adjust as needed)
      console.log(`${iterations} requests completed in ${duration}ms`);
      expect(duration).toBeLessThan(30000); // 30 seconds max
    });
  });
});
