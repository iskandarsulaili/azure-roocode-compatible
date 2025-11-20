/**
 * Chat routes integration tests
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';

// Mock fetch for handlers
const mockFetch = vi.fn();
global.fetch = mockFetch as any;

// Mock Anthropic SDK
vi.mock('@anthropic-ai/foundry-sdk', () => {
  const MockAnthropicFoundry = vi.fn().mockImplementation(() => ({
    messages: {
      create: vi.fn().mockResolvedValue({
        id: 'msg_123',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Hello!' }],
        model: 'claude-sonnet-4-5',
        stop_reason: 'end_turn',
        usage: { input_tokens: 10, output_tokens: 5 },
      }),
    },
  }));

  return { default: MockAnthropicFoundry };
});

describe('Chat Routes Integration', () => {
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

  it('should return 401 without authentication', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('should return 401 with invalid API key', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer wrong-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('should return 400 for missing model', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        messages: [{ role: 'user', content: 'Hi' }],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should return 400 for missing messages', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should return 400 for empty messages array', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should return 400 for invalid message structure', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user' }], // Missing content
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should return 400 for unknown model', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'unknown-model',
        messages: [{ role: 'user', content: 'Hi' }],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should handle valid Claude request', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 100,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.object).toBe('chat.completion');
    expect(body.choices).toHaveLength(1);
  });

  it('should handle valid GPT request with mocked fetch', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-123',
        object: 'chat.completion',
        created: Date.now(),
        model: 'gpt-5-pro',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: 'Hello!' },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
      }),
    });

    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'gpt-5-pro',
        messages: [{ role: 'user', content: 'Hi' }],
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.object).toBe('chat.completion');
  });

  it('should validate temperature parameter', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
        temperature: 'invalid', // Should be number
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should validate max_tokens parameter', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 'invalid', // Should be number
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should validate stream parameter', async () => {
    const response = await server.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      headers: {
        authorization: 'Bearer test-api-key',
      },
      payload: {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hi' }],
        stream: 12345, // Should be boolean
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
