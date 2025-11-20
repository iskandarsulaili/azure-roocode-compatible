/**
 * GPT-5.1 handler for Azure OpenAI API
 */

import type {
  OpenRouterChatRequest,
  OpenRouterChatResponse,
  AzureOpenAIChatResponse,
  ModelHandler,
} from '../types/index.js';
import { config } from '../config/index.js';
import { transformToAzureOpenAIRequest } from '../transformers/request.js';
import { transformAzureOpenAIToOpenRouter } from '../transformers/response.js';
import {
  transformAzureOpenAIStreamToOpenRouter,
  createInitialStreamChunk,
} from '../transformers/stream.js';
import { AzureAPIError } from '../utils/errors.js';
import { logAzureApiCall, logError } from '../utils/logger.js';
import { generateChatCompletionId } from '../utils/id-generator.js';

/**
 * Build GPT-5.1 endpoint URL with deployment and api-version
 */
function buildGPT51Endpoint(): string {
  const baseUrl = config.gpt51.endpoint.replace(/\/$/, ''); // Remove trailing slash
  const deployment = config.gpt51.deployment;
  const apiVersion = config.gpt51.apiVersion;

  return `${baseUrl}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;
}

/**
 * Handle streaming response from Azure OpenAI
 */
export async function* handleGPT51Stream(
  response: Response,
  model: string,
  completionId: string,
  requestId: string
): AsyncIterable<string> {
  if (!response.body) {
    throw new AzureAPIError('No response body received from GPT-5.1');
  }

  try {
    // Send initial chunk with role
    yield createInitialStreamChunk(model, completionId);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Split by double newlines (SSE format)
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || ''; // Keep incomplete chunk in buffer

      for (const chunk of chunks) {
        if (chunk.trim()) {
          const transformedChunk = transformAzureOpenAIStreamToOpenRouter(chunk, model);
          yield transformedChunk;
        }
      }
    }

    // Process any remaining buffer
    if (buffer.trim()) {
      const transformedChunk = transformAzureOpenAIStreamToOpenRouter(buffer, model);
      yield transformedChunk;
    }
  } catch (error) {
    logError(error as Error, requestId, { model, streaming: true });
    if (error instanceof Error) {
      throw new AzureAPIError(`GPT-5.1 streaming error: ${error.message}`, undefined, error);
    }
    throw error;
  }
}

/**
 * GPT-5.1 handler implementation
 */
export class GPT51Handler implements ModelHandler {
  async handleChatCompletion(
    request: OpenRouterChatRequest,
    streaming: boolean
  ): Promise<OpenRouterChatResponse | AsyncIterable<string>> {
    const requestId = request.requestId || 'unknown';
    const model = 'gpt-5.1';

    try {
      const azureRequest = transformToAzureOpenAIRequest(request, requestId, 'gpt-5.1');
      const endpoint = buildGPT51Endpoint();

      logAzureApiCall(requestId, model, endpoint, streaming);

      // Make HTTP request to Azure OpenAI endpoint
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.gpt51.apiKey}`,
        },
        body: JSON.stringify(azureRequest),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new AzureAPIError(
          `GPT-5.1 API error: ${response.status} ${response.statusText}`,
          response.status,
          errorText
        );
      }

      if (streaming) {
        // Streaming response
        const completionId = generateChatCompletionId();
        return handleGPT51Stream(response, model, completionId, requestId);
      } else {
        // Non-streaming response
        const azureResponse = (await response.json()) as AzureOpenAIChatResponse;
        return transformAzureOpenAIToOpenRouter(azureResponse, requestId, model);
      }
    } catch (error) {
      logError(error as Error, requestId, { model, streaming });

      if (error instanceof AzureAPIError) {
        throw error;
      }

      if (error instanceof Error) {
        throw new AzureAPIError(`GPT-5.1 error: ${error.message}`, undefined, error);
      }

      throw new AzureAPIError('Unknown GPT-5.1 error', undefined, error);
    }
  }
}

// Export singleton instance
export const gpt51Handler = new GPT51Handler();
