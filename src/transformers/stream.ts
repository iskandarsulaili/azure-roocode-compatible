/**
 * Streaming transformers: Azure SSE → OpenRouter SSE
 */

import type { OpenRouterStreamChunk, AnthropicStreamEvent } from '../types/index.js';
import { getCurrentTimestamp } from '../utils/id-generator.js';

/**
 * Transform Anthropic SSE event to OpenRouter SSE format
 */
export function transformAnthropicStreamToOpenRouter(
  event: AnthropicStreamEvent,
  model: string,
  completionId: string
): string | null {
  // Handle different event types
  switch (event.type) {
    case 'content_block_delta': {
      // This is the actual content streaming
      const delta = event.delta as { type: string; text?: string };
      if (delta.type === 'text_delta' && delta.text) {
        const chunk: OpenRouterStreamChunk = {
          id: completionId,
          object: 'chat.completion.chunk',
          created: getCurrentTimestamp(),
          model,
          choices: [
            {
              index: 0,
              delta: {
                content: delta.text,
              },
              finish_reason: null,
            },
          ],
        };
        return `data: ${JSON.stringify(chunk)}\n\n`;
      }
      return null;
    }

    case 'message_delta': {
      // Message completed, check for stop_reason
      const delta = event.delta as { stop_reason?: string };
      if (delta.stop_reason) {
        const chunk: OpenRouterStreamChunk = {
          id: completionId,
          object: 'chat.completion.chunk',
          created: getCurrentTimestamp(),
          model,
          choices: [
            {
              index: 0,
              delta: {},
              finish_reason:
                delta.stop_reason === 'end_turn' || delta.stop_reason === 'stop_sequence'
                  ? 'stop'
                  : delta.stop_reason === 'max_tokens'
                    ? 'length'
                    : null,
            },
          ],
        };
        return `data: ${JSON.stringify(chunk)}\n\n`;
      }
      return null;
    }

    case 'message_stop':
      // Stream completed
      return 'data: [DONE]\n\n';

    case 'message_start':
    case 'content_block_start':
    case 'content_block_stop':
    case 'ping':
      // Ignore these events
      return null;

    case 'error': {
      // Error event - log but don't send to client
      // Client will get HTTP error instead
      console.error('Anthropic stream error:', event);
      return null;
    }

    default:
      return null;
  }
}

/**
 * Transform Azure OpenAI SSE chunk to OpenRouter SSE format
 * Azure OpenAI already uses OpenAI-compatible SSE, so mostly pass-through
 */
export function transformAzureOpenAIStreamToOpenRouter(chunk: string, model: string): string {
  // Azure OpenAI sends chunks in format: "data: {json}\n\n" or "data: [DONE]\n\n"
  if (chunk.trim() === 'data: [DONE]' || chunk.includes('[DONE]')) {
    return 'data: [DONE]\n\n';
  }

  try {
    // Extract JSON from SSE format
    const jsonMatch = chunk.match(/data: ({.+})/);
    if (!jsonMatch || !jsonMatch[1]) {
      return chunk; // Pass through as-is if not matching expected format
    }

    const data = JSON.parse(jsonMatch[1]) as any;

    // Ensure model field is set correctly
    if (data.model !== model) {
      data.model = model;
    }

    // Re-serialize with correct model
    return `data: ${JSON.stringify(data)}\n\n`;
  } catch {
    // If parsing fails, pass through as-is
    return chunk;
  }
}

/**
 * Create initial SSE chunk for streaming (role message)
 */
export function createInitialStreamChunk(model: string, completionId: string): string {
  const chunk: OpenRouterStreamChunk = {
    id: completionId,
    object: 'chat.completion.chunk',
    created: getCurrentTimestamp(),
    model,
    choices: [
      {
        index: 0,
        delta: {
          role: 'assistant',
        },
        finish_reason: null,
      },
    ],
  };
  return `data: ${JSON.stringify(chunk)}\n\n`;
}
