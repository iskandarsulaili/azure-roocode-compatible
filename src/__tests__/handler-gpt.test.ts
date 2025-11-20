/**
 * GPT handlers tests with mocked fetch
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createMockRequest, createMockAzureOpenAIResponse } from './setup.js';

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch as any;

describe('GPT-5-Pro Handler', () => {
  let gpt5ProHandler: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    const handlerModule = await import('../handlers/gpt5-pro.js');
    gpt5ProHandler = handlerModule.gpt5ProHandler;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should handle non-streaming request successfully', async () => {
    const mockResponse = createMockAzureOpenAIResponse();
    
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });

    const request = createMockRequest({
      model: 'gpt-5-pro',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    const result = await gpt5ProHandler.handleChatCompletion(request, false);

    expect(result).toBeDefined();
    expect(result.choices).toHaveLength(1);
    expect(result.model).toBe('gpt-5-pro');
  });

  it('should handle streaming request successfully', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"id":"test","choices":[{"delta":{"content":"Hi"}}]}\n\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    mockFetch.mockResolvedValue({
      ok: true,
      body: stream,
    });

    const request = createMockRequest({
      model: 'gpt-5-pro',
      messages: [{ role: 'user', content: 'Hi' }],
      stream: true,
    });

    const result = await gpt5ProHandler.handleChatCompletion(request, true);

    const chunks: string[] = [];
    for await (const chunk of result as AsyncIterable<string>) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.some(c => c.includes('assistant'))).toBe(true);
  });

  it('should handle API errors', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      text: async () => 'Error details',
    });

    const request = createMockRequest({
      model: 'gpt-5-pro',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    await expect(gpt5ProHandler.handleChatCompletion(request, false)).rejects.toThrow();
  });

  it('should handle streaming without body', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      body: null,
    });

    const request = createMockRequest({
      model: 'gpt-5-pro',
      messages: [{ role: 'user', content: 'Hi' }],
      stream: true,
    });

    const result = await gpt5ProHandler.handleChatCompletion(request, true);
    
    await expect(async () => {
      for await (const _ of result as AsyncIterable<string>) {
        // Should throw
      }
    }).rejects.toThrow();
  });
});

describe('GPT-5.1 Handler', () => {
  let gpt51Handler: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    const handlerModule = await import('../handlers/gpt51.ts');
    gpt51Handler = handlerModule.gpt51Handler;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should handle non-streaming request successfully', async () => {
    const mockResponse = createMockAzureOpenAIResponse();
    
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });

    const request = createMockRequest({
      model: 'gpt-5.1',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    const result = await gpt51Handler.handleChatCompletion(request, false);

    expect(result).toBeDefined();
    expect(result.choices).toHaveLength(1);
    expect(result.model).toBe('gpt-5.1');
  });

  it('should handle streaming request successfully', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"id":"test","choices":[{"delta":{"content":"Hi"}}]}\n\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });

    mockFetch.mockResolvedValue({
      ok: true,
      body: stream,
    });

    const request = createMockRequest({
      model: 'gpt-5.1',
      messages: [{ role: 'user', content: 'Hi' }],
      stream: true,
    });

    const result = await gpt51Handler.handleChatCompletion(request, true);

    const chunks: string[] = [];
    for await (const chunk of result as AsyncIterable<string>) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBeGreaterThan(0);
  });

  it('should handle API errors', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      text: async () => 'Service is down',
    });

    const request = createMockRequest({
      model: 'gpt-5.1',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    await expect(gpt51Handler.handleChatCompletion(request, false)).rejects.toThrow();
  });

  it('should build correct endpoint URL', async () => {
    const mockResponse = createMockAzureOpenAIResponse();
    
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });

    const request = createMockRequest({
      model: 'gpt-5.1',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    await gpt51Handler.handleChatCompletion(request, false);

    expect(mockFetch).toHaveBeenCalled();
    const callArgs = mockFetch.mock.calls[0];
    expect(callArgs[0]).toContain('/openai/deployments/');
    expect(callArgs[0]).toContain('api-version=');
  });
});
