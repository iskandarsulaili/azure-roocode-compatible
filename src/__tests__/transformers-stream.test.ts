/**
 * Stream transformers tests
 */

import { describe, it, expect } from 'vitest';
import {
  transformAnthropicStreamToOpenRouter,
  transformAzureOpenAIStreamToOpenRouter,
  createInitialStreamChunk,
} from '../transformers/stream.js';

describe('Stream Transformers', () => {
  describe('createInitialStreamChunk', () => {
    it('should create initial SSE chunk with role', () => {
      const chunk = createInitialStreamChunk('claude-sonnet-4-5', 'chatcmpl-123');
      
      expect(chunk).toContain('data: ');
      expect(chunk).toContain('\n\n');
      expect(chunk).toContain('"role":"assistant"');
      expect(chunk).toContain('"model":"claude-sonnet-4-5"');
      expect(chunk).toContain('"id":"chatcmpl-123"');
    });
  });

  describe('transformAnthropicStreamToOpenRouter', () => {
    it('should transform content_block_delta event', () => {
      const event = {
        type: 'content_block_delta',
        delta: {
          type: 'text_delta',
          text: 'Hello world',
        },
      };

      const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
      
      expect(result).toContain('data: ');
      expect(result).toContain('Hello world');
      expect(result).toContain('"finish_reason":null');
    });

    it('should handle message_delta with stop_reason', () => {
      const event = {
        type: 'message_delta',
        delta: {
          stop_reason: 'end_turn',
        },
      };

      const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
      
      expect(result).toContain('data: ');
      expect(result).toContain('"finish_reason":"stop"');
    });

    it('should handle max_tokens stop_reason', () => {
      const event = {
        type: 'message_delta',
        delta: {
          stop_reason: 'max_tokens',
        },
      };

      const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
      
      expect(result).toContain('"finish_reason":"length"');
    });

    it('should return [DONE] for message_stop', () => {
      const event = {
        type: 'message_stop',
      };

      const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
      
      expect(result).toBe('data: [DONE]\n\n');
    });

    it('should return null for ignored events', () => {
      const events = [
        { type: 'message_start' },
        { type: 'content_block_start' },
        { type: 'content_block_stop' },
        { type: 'ping' },
      ];

      events.forEach((event) => {
        const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
        expect(result).toBeNull();
      });
    });

    it('should return null for error events', () => {
      const event = {
        type: 'error',
        error: { message: 'Test error' },
      };

      const consoleError = console.error;
      console.error = () => {}; // Suppress console.error during test

      const result = transformAnthropicStreamToOpenRouter(event as any, 'test-model', 'test-id');
      
      expect(result).toBeNull();

      console.error = consoleError; // Restore console.error
    });
  });

  describe('transformAzureOpenAIStreamToOpenRouter', () => {
    it('should pass through [DONE] message', () => {
      const chunk = 'data: [DONE]\n\n';
      const result = transformAzureOpenAIStreamToOpenRouter(chunk, 'gpt-5-pro');
      
      expect(result).toBe('data: [DONE]\n\n');
    });

    it('should preserve and update model field', () => {
      const chunk = 'data: {"id":"test","model":"wrong-model","choices":[{"delta":{"content":"Hi"}}]}\n\n';
      const result = transformAzureOpenAIStreamToOpenRouter(chunk, 'gpt-5-pro');
      
      expect(result).toContain('"model":"gpt-5-pro"');
      expect(result).not.toContain('"model":"wrong-model"');
    });

    it('should pass through malformed chunks', () => {
      const chunk = 'not a valid chunk';
      const result = transformAzureOpenAIStreamToOpenRouter(chunk, 'gpt-5-pro');
      
      expect(result).toBe(chunk);
    });

    it('should handle chunks without JSON', () => {
      const chunk = 'data: some text\n\n';
      const result = transformAzureOpenAIStreamToOpenRouter(chunk, 'gpt-5-pro');
      
      expect(result).toBe(chunk);
    });
  });
});
