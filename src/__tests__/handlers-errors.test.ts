import { describe, it, expect, vi, beforeEach } from 'vitest';
import { gpt5ProHandler, handleGPT5ProStream } from '../handlers/gpt5-pro.js';
import { gpt51Handler, handleGPT51Stream } from '../handlers/gpt51.js';
import { createMockRequest } from './setup.js';

// Mock config
vi.mock('../config/index.js', () => ({
  config: {
    server: {
      port: 3000,
      env: 'test',
      logLevel: 'silent',
    },
    gpt5Pro: { endpoint: 'https://test', apiKey: 'key', defaults: {} },
    gpt51: { endpoint: 'https://test', apiKey: 'key', deploymentName: 'dep', apiVersion: 'v1', defaults: {} },
  },
}));

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('Handler Errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GPT-5-Pro', () => {
    it('should handle non-200 response', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        text: async () => 'Rate limit exceeded',
      });

      const req = createMockRequest();
      await expect(gpt5ProHandler.handleChatCompletion(req, false)).rejects.toThrow('GPT-5-Pro API error: 429 Too Many Requests');
    });

    it('should handle missing response body in stream', async () => {
        await expect(async () => {
            const stream = handleGPT5ProStream({} as any, 'gpt-5-pro', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toThrow('No response body');
    });

    it('should handle stream read error', async () => {
        const mockResponse = {
            body: {
                getReader: () => ({
                    read: vi.fn().mockRejectedValue(new Error('Stream broken')),
                }),
            },
        } as any;

        await expect(async () => {
            const stream = handleGPT5ProStream(mockResponse, 'gpt-5-pro', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toThrow('GPT-5-Pro streaming error: Stream broken');
    });

    it('should handle non-Error throw in stream', async () => {
        const mockResponse = {
            body: {
                getReader: () => ({
                    read: vi.fn().mockRejectedValue('String error'),
                }),
            },
        } as any;

        await expect(async () => {
            const stream = handleGPT5ProStream(mockResponse, 'gpt-5-pro', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toBe('String error');
    });

    it('should handle non-Error throw in handler', async () => {
        mockFetch.mockRejectedValue('String error');
        const req = createMockRequest();
        await expect(gpt5ProHandler.handleChatCompletion(req, false)).rejects.toThrow('Unknown GPT-5-Pro error');
    });
  });
  
  describe('GPT-5.1', () => {
      it('should handle non-200 response', async () => {
          mockFetch.mockResolvedValue({
              ok: false,
              status: 400,
              statusText: 'Bad Request',
              text: async () => 'Bad Request',
          });
          
          const req = createMockRequest();
          await expect(gpt51Handler.handleChatCompletion(req, false)).rejects.toThrow('GPT-5.1 API error: 400 Bad Request');
      });
      
      it('should handle missing response body in stream', async () => {
          await expect(async () => {
              const stream = handleGPT51Stream({} as any, 'gpt-5.1', 'id', 'req-id');
              for await (const _ of stream) {}
          }).rejects.toThrow('No response body');
      });

    it('should handle stream read error', async () => {
        const mockResponse = {
            body: {
                getReader: () => ({
                    read: vi.fn().mockRejectedValue(new Error('Stream broken')),
                }),
            },
        } as any;

        await expect(async () => {
            const stream = handleGPT51Stream(mockResponse, 'gpt-5.1', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toThrow('GPT-5.1 streaming error: Stream broken');
    });

    it('should handle non-Error throw in stream', async () => {
        const mockResponse = {
            body: {
                getReader: () => ({
                    read: vi.fn().mockRejectedValue('String error'),
                }),
            },
        } as any;

        await expect(async () => {
            const stream = handleGPT51Stream(mockResponse, 'gpt-5.1', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toBe('String error');
    });

    it('should handle generic error in handler', async () => {
        mockFetch.mockRejectedValue(new Error('Network error'));
        const req = createMockRequest();
        await expect(gpt51Handler.handleChatCompletion(req, false)).rejects.toThrow('GPT-5.1 error: Network error');
    });

    it('should handle non-Error throw in handler', async () => {
        mockFetch.mockRejectedValue('String error');
        const req = createMockRequest();
        await expect(gpt51Handler.handleChatCompletion(req, false)).rejects.toThrow('Unknown GPT-5.1 error');
    });
  });
});
