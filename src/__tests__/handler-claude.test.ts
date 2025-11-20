/**
 * Claude handler tests with mocked Anthropic SDK
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createMockRequest } from './setup.js';

// Create a shared mock instance
const mockMessagesCreate = vi.fn();
const mockAnthropicInstance = {
  messages: {
    create: mockMessagesCreate,
  },
};

// Mock the Anthropic SDK constructor to return the shared instance
vi.mock('@anthropic-ai/foundry-sdk', () => {
  return {
    default: vi.fn().mockImplementation(() => mockAnthropicInstance),
  };
});

describe('Claude Handler', () => {
  let claudeHandler: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Import after mocks are set up
    const handlerModule = await import('../handlers/claude.js');
    claudeHandler = handlerModule.claudeHandler;
  });

  it('should handle non-streaming request successfully', async () => {
    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [{ type: 'text', text: 'Hello!' }],
      model: 'claude-sonnet-4-5',
      stop_reason: 'end_turn',
      usage: { input_tokens: 10, output_tokens: 5 },
    };

    mockMessagesCreate.mockResolvedValue(mockResponse);

    const request = createMockRequest({
      model: 'claude-sonnet-4-5',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    const result = await claudeHandler.handleChatCompletion(request, false);

    expect(result).toBeDefined();
    expect(result.choices).toHaveLength(1);
    expect(result.choices[0].message.content).toBe('Hello!');
  });

  it('should handle streaming request successfully', async () => {
    const mockStream = {
      async *[Symbol.asyncIterator]() {
        yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello' } };
        yield { type: 'message_stop' };
      },
    };

    mockMessagesCreate.mockResolvedValue(mockStream);

    const request = createMockRequest({
      model: 'claude-sonnet-4-5',
      messages: [{ role: 'user', content: 'Hi' }],
      stream: true,
    });

    const result = await claudeHandler.handleChatCompletion(request, true);

    expect(result).toBeDefined();
    
    // Consume the async iterable
    const chunks: string[] = [];
    for await (const chunk of result as AsyncIterable<string>) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.some(c => c.includes('Hello'))).toBe(true);
    expect(chunks.some(c => c.includes('[DONE]'))).toBe(true);
  });

  it('should handle API errors', async () => {
    mockMessagesCreate.mockRejectedValue(new Error('API Error'));

    const request = createMockRequest({
      model: 'claude-sonnet-4-5',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    await expect(claudeHandler.handleChatCompletion(request, false)).rejects.toThrow();
  });

  it('should handle streaming errors', async () => {
    const mockStream = {
      async *[Symbol.asyncIterator]() {
        throw new Error('Stream error');
      },
    };

    mockMessagesCreate.mockResolvedValue(mockStream);

    const request = createMockRequest({
      model: 'claude-sonnet-4-5',
      messages: [{ role: 'user', content: 'Hi' }],
      stream: true,
    });

    const result = await claudeHandler.handleChatCompletion(request, true);

    await expect(async () => {
      for await (const _ of result as AsyncIterable<string>) {
        // Should throw
      }
    }).rejects.toThrow();
  });
});
