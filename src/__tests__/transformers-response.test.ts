/**
 * Response transformer tests
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { createMockAnthropicResponse, createMockAzureOpenAIResponse } from './setup.js';

describe('Response Transformers', () => {
  let transformAnthropicToOpenRouter: any;
  let transformAzureOpenAIToOpenRouter: any;

  beforeAll(async () => {
    const module = await import('../transformers/response.js');
    transformAnthropicToOpenRouter = module.transformAnthropicToOpenRouter;
    transformAzureOpenAIToOpenRouter = module.transformAzureOpenAIToOpenRouter;
  });

  describe('transformAnthropicToOpenRouter', () => {
    it('should transform Anthropic response to OpenRouter format', () => {
      const anthropicResponse = createMockAnthropicResponse();

      const result = transformAnthropicToOpenRouter(
        anthropicResponse,
        'test-req-1',
        'claude-sonnet-4-5'
      );

      expect(result.object).toBe('chat.completion');
      expect(result.model).toBe('claude-sonnet-4-5');
      expect(result.choices).toHaveLength(1);
      expect(result.choices[0]?.message.role).toBe('assistant');
      expect(result.choices[0]?.message.content).toBe('Hello! How can I help you?');
      expect(result.choices[0]?.finish_reason).toBe('stop');
    });

    it('should map stop_reason correctly', () => {
      const anthropicResponse = createMockAnthropicResponse({
        stop_reason: 'max_tokens',
      });

      const result = transformAnthropicToOpenRouter(
        anthropicResponse,
        'test-req-2',
        'claude-sonnet-4-5'
      );

      expect(result.choices[0]?.finish_reason).toBe('length');
    });

    it('should include usage information', () => {
      const anthropicResponse = createMockAnthropicResponse({
        usage: {
          input_tokens: 15,
          output_tokens: 25,
        },
      });

      const result = transformAnthropicToOpenRouter(
        anthropicResponse,
        'test-req-3',
        'claude-sonnet-4-5'
      );

      expect(result.usage?.prompt_tokens).toBe(15);
      expect(result.usage?.completion_tokens).toBe(25);
      expect(result.usage?.total_tokens).toBe(40);
    });

    it('should handle multiple content blocks', () => {
      const anthropicResponse = createMockAnthropicResponse({
        content: [
          { type: 'text', text: 'Part 1' },
          { type: 'text', text: 'Part 2' },
        ],
      });

      const result = transformAnthropicToOpenRouter(
        anthropicResponse,
        'test-req-4',
        'claude-sonnet-4-5'
      );

      expect(result.choices[0]?.message.content).toBe('Part 1Part 2');
    });
  });

  describe('transformAzureOpenAIToOpenRouter', () => {
    it('should transform Azure OpenAI response to OpenRouter format', () => {
      const azureResponse = createMockAzureOpenAIResponse();

      const result = transformAzureOpenAIToOpenRouter(azureResponse, 'test-req-5', 'gpt-5-pro');

      expect(result.object).toBe('chat.completion');
      expect(result.model).toBe('gpt-5-pro');
      expect(result.choices).toHaveLength(1);
      expect(result.choices[0]?.message.role).toBe('assistant');
      expect(result.choices[0]?.message.content).toBe('Hello! How can I help you?');
    });

    it('should preserve usage information', () => {
      const azureResponse = createMockAzureOpenAIResponse({
        usage: {
          prompt_tokens: 20,
          completion_tokens: 30,
          total_tokens: 50,
        },
      });

      const result = transformAzureOpenAIToOpenRouter(azureResponse, 'test-req-6', 'gpt-5.1');

      expect(result.usage?.prompt_tokens).toBe(20);
      expect(result.usage?.completion_tokens).toBe(30);
      expect(result.usage?.total_tokens).toBe(50);
    });

    it('should update model field', () => {
      const azureResponse = createMockAzureOpenAIResponse({
        model: 'azure-gpt-5-pro',
      });

      const result = transformAzureOpenAIToOpenRouter(azureResponse, 'test-req-7', 'gpt-5-pro');

      expect(result.model).toBe('gpt-5-pro');
    });
  });
});
