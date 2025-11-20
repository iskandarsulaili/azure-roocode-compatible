/**
 * Test setup and utilities
 */

import { beforeAll } from 'vitest';

// Setup test environment
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.PORT = '3001';
  process.env.MIDDLEWARE_API_KEY = 'test-api-key';
  process.env.LOG_LEVEL = 'error'; // Reduce noise in tests

  // Claude test config
  process.env.CLAUDE_ENDPOINT = 'https://test.azure.com/anthropic/';
  process.env.CLAUDE_API_KEY = 'test-claude-key';
  process.env.CLAUDE_DEPLOYMENT = 'claude-sonnet-4-5';
  process.env.CLAUDE_API_VERSION = '2023-06-01';

  // GPT-5-Pro test config
  process.env.GPT5PRO_ENDPOINT = 'https://test-gpt5pro.azure.com/';
  process.env.GPT5PRO_API_KEY = 'test-gpt5pro-key';

  // GPT-5.1 test config
  process.env.GPT51_ENDPOINT = 'https://test-gpt51.azure.com';
  process.env.GPT51_API_KEY = 'test-gpt51-key';
  process.env.GPT51_DEPLOYMENT = 'gpt-5.1';
  process.env.GPT51_API_VERSION = '2025-01-01-preview';
});

// Helper to create mock OpenRouter request
export function createMockRequest(overrides?: Partial<any>) {
  return {
    model: 'claude-sonnet-4-5',
    messages: [
      { role: 'user', content: 'Hello' },
    ],
    max_tokens: 100,
    ...overrides,
  };
}

// Helper to create mock Anthropic response
export function createMockAnthropicResponse(overrides?: Partial<any>) {
  return {
    id: 'msg_test123',
    type: 'message',
    role: 'assistant',
    content: [
      { type: 'text', text: 'Hello! How can I help you?' },
    ],
    model: 'claude-sonnet-4-5',
    stop_reason: 'end_turn',
    usage: {
      input_tokens: 10,
      output_tokens: 20,
    },
    ...overrides,
  };
}

// Helper to create mock Azure OpenAI response
export function createMockAzureOpenAIResponse(overrides?: Partial<any>) {
  return {
    id: 'chatcmpl-test123',
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model: 'gpt-5-pro',
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: 'Hello! How can I help you?',
        },
        finish_reason: 'stop',
      },
    ],
    usage: {
      prompt_tokens: 10,
      completion_tokens: 20,
      total_tokens: 30,
    },
    ...overrides,
  };
}

// Helper to create mock Fastify reply
import { vi } from 'vitest';
export function createMockReply() {
  return {
    status: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
    header: vi.fn().mockReturnThis(),
  };
}
