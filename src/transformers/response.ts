/**
 * Response transformers: Azure APIs → OpenRouter
 */

import type {
  OpenRouterChatResponse,
  AnthropicMessagesResponse,
  AzureOpenAIChatResponse,
} from '../types/index.js';
import { generateChatCompletionId, getCurrentTimestamp } from '../utils/id-generator.js';
import { logTransformation } from '../utils/logger.js';

/**
 * Map Anthropic stop_reason to OpenRouter finish_reason
 */
function mapAnthropicStopReason(
  stopReason: string | null
): 'stop' | 'length' | 'content_filter' | null {
  if (!stopReason) return null;

  switch (stopReason) {
    case 'end_turn':
    case 'stop_sequence':
      return 'stop';
    case 'max_tokens':
      return 'length';
    default:
      return null;
  }
}

/**
 * Transform Anthropic response to OpenRouter format
 */
export function transformAnthropicToOpenRouter(
  response: AnthropicMessagesResponse,
  requestId: string,
  model: string
): OpenRouterChatResponse {
  // Extract text content from Anthropic's content blocks
  const content = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');

  const openRouterResponse: OpenRouterChatResponse = {
    id: generateChatCompletionId(),
    object: 'chat.completion',
    created: getCurrentTimestamp(),
    model,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content,
        },
        finish_reason: mapAnthropicStopReason(response.stop_reason),
      },
    ],
    usage: {
      prompt_tokens: response.usage.input_tokens,
      completion_tokens: response.usage.output_tokens,
      total_tokens: response.usage.input_tokens + response.usage.output_tokens,
    },
  };

  logTransformation(requestId, 'anthropic_to_openrouter', {
    contentBlocks: response.content.length,
    totalTokens: openRouterResponse.usage?.total_tokens,
  });

  return openRouterResponse;
}

/**
 * Transform Azure OpenAI response to OpenRouter format
 * (Mostly pass-through since Azure OpenAI is already OpenAI-compatible)
 */
export function transformAzureOpenAIToOpenRouter(
  response: AzureOpenAIChatResponse,
  requestId: string,
  model: string
): OpenRouterChatResponse {
  // Azure OpenAI response is already very similar to OpenRouter format
  // Just ensure consistent field naming and add our own ID
  const openRouterResponse: OpenRouterChatResponse = {
    id: generateChatCompletionId(),
    object: 'chat.completion',
    created: getCurrentTimestamp(),
    model,
    choices: response.choices.map((choice) => ({
      index: choice.index,
      message: {
        role: 'assistant',
        content: choice.message.content,
      },
      finish_reason: choice.finish_reason,
    })),
    usage: response.usage,
  };

  logTransformation(requestId, 'azure_openai_to_openrouter', {
    choices: response.choices.length,
    totalTokens: response.usage?.total_tokens,
  });

  return openRouterResponse;
}
