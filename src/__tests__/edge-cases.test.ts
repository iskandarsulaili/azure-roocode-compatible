/**
 * Additional edge case tests for complete coverage
 */

import { describe, it, expect, beforeAll } from 'vitest';

describe('Edge Cases and Uncovered Paths', () => {
  describe('Config Edge Cases', () => {
    it('should handle optional parameters when undefined', async () => {
      const { config } = await import('../config/index.js');
      
      // Test that defaults exist
      expect(config.claude.defaults).toBeDefined();
      expect(config.gpt5Pro.defaults).toBeDefined();
      expect(config.gpt51.defaults).toBeDefined();
    });

    it('should have valid URL endpoints', async () => {
      const { config } = await import('../config/index.js');
      
      expect(config.claude.endpoint).toMatch(/^https?:\/\//);
      expect(config.gpt5Pro.endpoint).toMatch(/^https?:\/\//);
      expect(config.gpt51.endpoint).toMatch(/^https?:\/\//);
    });
  });

  describe('Error Edge Cases', () => {
    let errors: any;

    beforeAll(async () => {
      errors = await import('../utils/errors.js');
    });

    it('should handle AzureAPIError with all parameters', () => {
      const error = new errors.AzureAPIError('Test error', 429, 'Rate limited');
      
      expect(error.message).toContain('Test error');
      expect(error.statusCode).toBe(429);
      expect(error.azureStatusCode).toBe(429);
    });

    it('should handle AzureAPIError without status code', () => {
      const error = new errors.AzureAPIError('Test error');
      
      expect(error.message).toContain('Test error');
      expect(error.statusCode).toBe(500);
    });

    it('should handle ValidationError with parameter', () => {
      const error = new errors.ValidationError('Invalid value', 'test_param');
      
      expect(error.message).toContain('Invalid value');
      expect(error.param).toBe('test_param');
    });

    it('should sanitize multiple API keys in error messages', () => {
      const error = new Error('Keys: sk-12345678901234567890 and Bearer abcdefghijklmnopqrstuvwxyz1234567890');
      const result = errors.toOpenRouterError(error);
      
      expect(result.error.message).toContain('[REDACTED]');
      expect(result.error.message).not.toContain('sk-12345678901234567890');
      expect(result.error.message).not.toContain('abcdefghijklmnopqrstuvwxyz1234567890');
    });
  });

  describe('Logger Edge Cases', () => {
    it('should log request with all parameters', async () => {
      const { logRequest } = await import('../utils/logger.js');
      
      expect(() => {
        logRequest('test-id', 'POST', '/v1/chat/completions', 'test-model', true);
      }).not.toThrow();
    });

    it('should log response without model', async () => {
      const { logResponse } = await import('../utils/logger.js');
      
      expect(() => {
        logResponse('test-id', 200, 1500);
      }).not.toThrow();
    });

    it('should log error with context', async () => {
      const { logError } = await import('../utils/logger.js');
      const error = new Error('Test error');
      
      expect(() => {
        logError(error, 'test-id', { extra: 'context' });
      }).not.toThrow();
    });
  });

  describe('Transformer Edge Cases', () => {
    let transformers: any;

    beforeAll(async () => {
      transformers = await import('../transformers/request.js');
    });

    it('should handle request without optional parameters', () => {
      const request = {
        model: 'claude-sonnet-4-5',
        messages: [{ role: 'user', content: 'Test' }],
      };

      const result = transformers.transformToAnthropicRequest(request, 'test-id');
      
      expect(result.model).toBe('claude-sonnet-4-5');
      expect(result.messages).toHaveLength(1);
    });

    it('should handle request with all parameters', () => {
      const request = {
        model: 'claude-sonnet-4-5',
        messages: [
          { role: 'system', content: 'System' },
          { role: 'user', content: 'User' },
        ],
        max_tokens: 500,
        temperature: 0.5,
        top_p: 0.95,
        stop: ['STOP1', 'STOP2'],
      };

      const result = transformers.transformToAnthropicRequest(request, 'test-id');
      
      expect(result.system).toBe('System');
      expect(result.max_tokens).toBe(500);
      expect(result.temperature).toBe(0.5);
      expect(result.top_p).toBe(0.95);
      expect(result.stop_sequences).toEqual(['STOP1', 'STOP2']);
    });

    it('should handle Azure OpenAI request with reasoning_effort', () => {
      const request = {
        model: 'gpt-5.1',
        messages: [{ role: 'user', content: 'Test' }],
        reasoning_effort: 'high' as const,
        frequency_penalty: 0.5,
        presence_penalty: 0.3,
      };

      const result = transformers.transformToAzureOpenAIRequest(request, 'test-id', 'gpt-5.1');
      
      expect(result.reasoning_effort).toBe('high');
      expect(result.frequency_penalty).toBe(0.5);
      expect(result.presence_penalty).toBe(0.3);
    });
  });

  describe('Stream Transformer Edge Cases', () => {
    let stream: any;

    beforeAll(async () => {
      stream = await import('../transformers/stream.js');
    });

    it('should handle Anthropic event without text', () => {
      const event = {
        type: 'content_block_delta',
        delta: { type: 'other_type' },
      };

      const result = stream.transformAnthropicStreamToOpenRouter(event, 'model', 'id');
      expect(result).toBeNull();
    });

    it('should handle message_delta without stop_reason', () => {
      const event = {
        type: 'message_delta',
        delta: {},
      };

      const result = stream.transformAnthropicStreamToOpenRouter(event, 'model', 'id');
      expect(result).toBeNull();
    });

    it('should handle unknown stop_reason', () => {
      const event = {
        type: 'message_delta',
        delta: { stop_reason: 'unknown_reason' },
      };

      const result = stream.transformAnthropicStreamToOpenRouter(event, 'model', 'id');
      expect(result).toContain('finish_reason');
    });

    it('should handle Azure OpenAI chunk with [DONE] in content', () => {
      const chunk = 'Some text [DONE] more text';
      const result = stream.transformAzureOpenAIStreamToOpenRouter(chunk, 'model');
      
      expect(result).toBe('data: [DONE]\n\n');
    });

    it('should handle malformed JSON in Azure chunk', () => {
      const chunk = 'data: {invalid json}\n\n';
      const result = stream.transformAzureOpenAIStreamToOpenRouter(chunk, 'model');
      
      expect(result).toBe(chunk);
    });
  });

  describe('Response Transformer Edge Cases', () => {
    let response: any;

    beforeAll(async () => {
      response = await import('../transformers/response.js');
    });

    it('should handle Anthropic response with null stop_reason', () => {
      const anthropicResponse = {
        id: 'test',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Response' }],
        model: 'claude',
        stop_reason: null,
        usage: { input_tokens: 10, output_tokens: 20 },
      };

      const result = response.transformAnthropicToOpenRouter(
        anthropicResponse,
        'req-id',
        'claude-sonnet-4-5'
      );

      expect(result.choices[0].finish_reason).toBeNull();
    });

    it('should handle Anthropic response with stop_sequence', () => {
      const anthropicResponse = {
        id: 'test',
        type: 'message',
        role: 'assistant',
        content: [{ type: 'text', text: 'Response' }],
        model: 'claude',
        stop_reason: 'stop_sequence',
        usage: { input_tokens: 10, output_tokens: 20 },
      };

      const result = response.transformAnthropicToOpenRouter(
        anthropicResponse,
        'req-id',
        'claude-sonnet-4-5'
      );

      expect(result.choices[0].finish_reason).toBe('stop');
    });

    it('should handle Azure OpenAI response with correct model', () => {
      const azureResponse = {
        id: 'test',
        object: 'chat.completion',
        created: Date.now(),
        model: 'gpt-5-pro',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: 'Response' },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
      };

      const result = response.transformAzureOpenAIToOpenRouter(azureResponse, 'req-id', 'gpt-5-pro');

      expect(result.model).toBe('gpt-5-pro');
    });
  });

  describe('ID Generator Edge Cases', () => {
    it('should generate high precision timestamp', async () => {
      const { getHighPrecisionTimestamp } = await import('../utils/id-generator.js');
      
      const ts1 = getHighPrecisionTimestamp();
      const ts2 = getHighPrecisionTimestamp();
      
      expect(ts2).toBeGreaterThanOrEqual(ts1);
      expect(typeof ts1).toBe('number');
      expect(typeof ts2).toBe('number');
    });
  });

  describe('Router Edge Cases', () => {
    it('should handle all model aliases', async () => {
      const { getCanonicalModelName } = await import('../handlers/router.js');
      
      expect(getCanonicalModelName('claude-sonnet-4.5')).toBe('claude-sonnet-4-5');
      expect(getCanonicalModelName('gpt5-pro')).toBe('gpt-5-pro');
      expect(getCanonicalModelName('gpt51')).toBe('gpt-5.1');
      expect(getCanonicalModelName('GPT-5.1')).toBe('gpt-5.1');
    });
  });
});
