/**
 * Claude/Anthropic handler for Azure AI Foundry
 */

import AnthropicFoundry from '@anthropic-ai/foundry-sdk';
import type {
  OpenRouterChatRequest,
  OpenRouterChatResponse,
  ModelHandler,
} from '../types/index.js';
import { config } from '../config/index.js';
import { transformToAnthropicRequest } from '../transformers/request.js';
import { transformAnthropicToOpenRouter } from '../transformers/response.js';
import {
  transformAnthropicStreamToOpenRouter,
  createInitialStreamChunk,
} from '../transformers/stream.js';
import { AzureAPIError } from '../utils/errors.js';
import { logAzureApiCall, logError } from '../utils/logger.js';
import { generateChatCompletionId } from '../utils/id-generator.js';

/**
 * Singleton Anthropic client
 */
let anthropicClient: AnthropicFoundry | null = null;

/**
 * Get or create Anthropic client
 */
function getAnthropicClient(): AnthropicFoundry {
  if (!anthropicClient) {
    anthropicClient = new AnthropicFoundry({
      apiKey: config.claude.apiKey,
      baseURL: config.claude.endpoint,
    });
  }
  return anthropicClient;
}

/**
 * Handle streaming response from Anthropic
 */
export async function* handleClaudeStream(
  stream: AsyncIterable<any>,
  model: string,
  completionId: string,
  requestId: string
): AsyncIterable<string> {
  try {
    // Send initial chunk with role
    yield createInitialStreamChunk(model, completionId);

    // Process stream events
    for await (const event of stream) {
      const chunk = transformAnthropicStreamToOpenRouter(event, model, completionId);
      if (chunk) {
        yield chunk;
      }
    }
  } catch (error) {
    logError(error as Error, requestId, { model, streaming: true });
    if (error instanceof Error) {
      throw new AzureAPIError(`Claude streaming error: ${error.message}`, undefined, error);
    }
    throw error;
  }
}

/**
 * Claude handler implementation
 */
export class ClaudeHandler implements ModelHandler {
  async handleChatCompletion(
    request: OpenRouterChatRequest,
    streaming: boolean
  ): Promise<OpenRouterChatResponse | AsyncIterable<string>> {
    const requestId = request.requestId || 'unknown';
    const model = 'claude-sonnet-4-5';

    try {
      const client = getAnthropicClient();
      const anthropicRequest = transformToAnthropicRequest(request, requestId);

      logAzureApiCall(requestId, model, config.claude.endpoint, streaming);

      if (streaming) {
        // Streaming response
        const stream = await client.messages.create({
          ...anthropicRequest,
          stream: true,
        });

        const completionId = generateChatCompletionId();
        return handleClaudeStream(stream, model, completionId, requestId);
      } else {
        // Non-streaming response
        const response = await client.messages.create({
          ...anthropicRequest,
          stream: false,
        });

        return transformAnthropicToOpenRouter(response as any, requestId, model);
      }
    } catch (error) {
      // Log the error
      logError(error as Error, requestId, { model, streaming });

      // Transform to AzureAPIError if not already
      if (error instanceof AzureAPIError) {
        throw error;
      }

      if (error instanceof Error) {
        throw new AzureAPIError(`Claude API error: ${error.message}`, undefined, error);
      }

      throw new AzureAPIError('Unknown Claude API error', undefined, error);
    }
  }
}

// Export singleton instance
export const claudeHandler = new ClaudeHandler();
