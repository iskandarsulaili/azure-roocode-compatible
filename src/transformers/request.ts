/**
 * Request transformers: OpenRouter → Azure APIs
 */

import type {
  OpenRouterChatRequest,
  AnthropicMessagesRequest,
  AnthropicMessage,
  AzureOpenAIChatRequest,
} from '../types/index.js';
import { config } from '../config/index.js';
import { logTransformation } from '../utils/logger.js';

/**
 * Transform OpenRouter request to Anthropic Messages API format
 */
export function transformToAnthropicRequest(
  request: OpenRouterChatRequest,
  requestId: string
): AnthropicMessagesRequest {
  // Extract system messages (Anthropic wants them separate)
  const systemMessages = request.messages.filter((msg) => msg.role === 'system');
  const nonSystemMessages = request.messages.filter((msg) => msg.role !== 'system');

  // Combine system messages into a single string
  const systemContent =
    systemMessages.length > 0 ? systemMessages.map((msg) => msg.content).join('\n\n') : undefined;

  // Convert messages to Anthropic format (only user and assistant)
  const anthropicMessages: AnthropicMessage[] = nonSystemMessages.map((msg) => {
    if (msg.role === 'system') {
      // Shouldn't happen due to filtering, but TypeScript needs this
      throw new Error('System messages should have been filtered out');
    }
    return {
      role: msg.role,
      content: msg.content,
    };
  });

  // Build request with defaults
  const anthropicRequest: AnthropicMessagesRequest = {
    model: config.claude.deployment,
    messages: anthropicMessages,
    max_tokens: request.max_tokens || config.claude.defaults.maxTokens,
    temperature: request.temperature ?? config.claude.defaults.temperature,
    top_p: request.top_p ?? config.claude.defaults.topP,
    top_k: config.claude.defaults.topK,
    stream: request.stream || false,
  };

  // Add system content if present
  if (systemContent) {
    anthropicRequest.system = systemContent;
  }

  // Add stop sequences if present
  if (request.stop) {
    anthropicRequest.stop_sequences = Array.isArray(request.stop) ? request.stop : [request.stop];
  }

  logTransformation(requestId, 'openrouter_to_anthropic', {
    systemMessages: systemMessages.length,
    messages: anthropicMessages.length,
    stream: anthropicRequest.stream,
  });

  return anthropicRequest;
}

/**
 * Transform OpenRouter request to Azure OpenAI format (GPT-5-Pro and GPT-5.1)
 */
export function transformToAzureOpenAIRequest(
  request: OpenRouterChatRequest,
  requestId: string,
  modelType: 'gpt-5-pro' | 'gpt-5.1'
): AzureOpenAIChatRequest {
  const defaults = modelType === 'gpt-5-pro' ? config.gpt5Pro.defaults : config.gpt51.defaults;

  // Azure OpenAI supports the same message format as OpenRouter
  const azureRequest: AzureOpenAIChatRequest = {
    model: modelType === 'gpt-5-pro' ? 'gpt-5-pro' : config.gpt51.deployment,
    messages: request.messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
    max_completion_tokens:
      request.max_tokens || defaults.maxCompletionTokens,
    temperature: request.temperature ?? defaults.temperature,
    top_p: request.top_p ?? defaults.topP,
    frequency_penalty: request.frequency_penalty ?? defaults.frequencyPenalty,
    presence_penalty: request.presence_penalty ?? defaults.presencePenalty,
    stream: request.stream || false,
  };

  // Add reasoning_effort if provided or use default
  if (request.reasoning_effort || defaults.reasoningEffort) {
    azureRequest.reasoning_effort = request.reasoning_effort || defaults.reasoningEffort;
  }

  // Add stop sequences if present
  if (request.stop) {
    azureRequest.stop = request.stop;
  }

  // Add n parameter if present
  if (request.n) {
    azureRequest.n = request.n;
  }

  logTransformation(requestId, `openrouter_to_${modelType}`, {
    messages: azureRequest.messages.length,
    stream: azureRequest.stream,
    reasoning_effort: azureRequest.reasoning_effort,
  });

  return azureRequest;
}
