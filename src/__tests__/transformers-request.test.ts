/**
 * Request transformer tests
 */

import { describe, it, expect, beforeAll } from 'vitest';
import type { OpenRouterChatRequest } from '../types/index.js';

describe('Request Transformers', () => {
  let transformToAnthropicRequest: any;
  let transformToAzureOpenAIRequest: any;

  beforeAll(async () => {
    const module = await import('../transformers/request.js');
    transformToAnthropicRequest = module.transformToAnthropicRequest;
    transformToAzureOpenAIRequest = module.transformToAzureOpenAIRequest;
  });

  describe('transformToAnthropicRequest', () => {
    it('should transform basic OpenRouter request to Anthropic format', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 100,
      };

      const result = transformToAnthropicRequest(request, 'test-req-1');

      expect(result.model).toBe('claude-sonnet-4-5');
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0]?.role).toBe('user');
      expect(result.messages[0]?.content).toBe('Hello');
      expect(result.max_tokens).toBe(100);
      expect(result.stream).toBe(false);
    });

    it('should extract and combine system messages', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [
          { role: 'system', content: 'You are helpful' },
          { role: 'user', content: 'Hello' },
          { role: 'assistant', content: 'Hi there!' },
        ],
      };

      const result = transformToAnthropicRequest(request, 'test-req-2');

      expect(result.system).toBe('You are helpful');
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0]?.role).toBe('user');
      expect(result.messages[1]?.role).toBe('assistant');
    });

    it('should combine multiple system messages', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [
          { role: 'system', content: 'System 1' },
          { role: 'system', content: 'System 2' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const result = transformToAnthropicRequest(request, 'test-req-3');

      expect(result.system).toBe('System 1\n\nSystem 2');
    });

    it('should handle temperature and top_p', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Test' }],
        temperature: 0.7,
        top_p: 0.9,
      };

      const result = transformToAnthropicRequest(request, 'test-req-4');

      expect(result.temperature).toBe(0.7);
      expect(result.top_p).toBe(0.9);
    });

    it('should handle stop sequences', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Test' }],
        stop: ['STOP', 'END'],
      };

      const result = transformToAnthropicRequest(request, 'test-req-5');

      expect(result.stop_sequences).toEqual(['STOP', 'END']);
    });

    it('should handle single stop string', () => {
      const request: OpenRouterChatRequest = {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Test' }],
        stop: 'STOP',
      };

      const result = transformToAnthropicRequest(request, 'test-req-6');

      expect(result.stop_sequences).toEqual(['STOP']);
    });
  });

  describe('transformToAzureOpenAIRequest', () => {
    it('should transform to Azure OpenAI format for GPT-5-Pro', () => {
      const request: OpenRouterChatRequest = {
        model: 'gpt-5-pro',
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 100,
        temperature: 0.8,
      };

      const result = transformToAzureOpenAIRequest(request, 'test-req-7', 'gpt-5-pro');

      expect(result.model).toBe('gpt-5-pro');
      expect(result.messages).toHaveLength(1);
      expect(result.max_completion_tokens).toBe(100);
      expect(result.temperature).toBe(0.8);
    });

    it('should handle system messages in messages array', () => {
      const request: OpenRouterChatRequest = {
        model: 'gpt-5.1',
        messages: [
          { role: 'system', content: 'You are helpful' },
          { role: 'user', content: 'Hello' },
        ],
      };

      const result = transformToAzureOpenAIRequest(request, 'test-req-8', 'gpt-5.1');

      expect(result.messages).toHaveLength(2);
      expect(result.messages[0]?.role).toBe('system');
      expect(result.messages[1]?.role).toBe('user');
    });

    it('should include frequency and presence penalties', () => {
      const request: OpenRouterChatRequest = {
        model: 'gpt-5-pro',
        messages: [{ role: 'user', content: 'Test' }],
        frequency_penalty: 0.5,
        presence_penalty: 0.3,
      };

      const result = transformToAzureOpenAIRequest(request, 'test-req-9', 'gpt-5-pro');

      expect(result.frequency_penalty).toBe(0.5);
      expect(result.presence_penalty).toBe(0.3);
    });

    it('should include reasoning_effort parameter', () => {
      const request: OpenRouterChatRequest = {
        model: 'gpt-5.1',
        messages: [{ role: 'user', content: 'Test' }],
        reasoning_effort: 'high',
      };

      const result = transformToAzureOpenAIRequest(request, 'test-req-10', 'gpt-5.1');

      expect(result.reasoning_effort).toBe('high');
    });
  });
});
