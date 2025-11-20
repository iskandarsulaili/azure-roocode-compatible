/**
 * Chat completions route handler
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { OpenRouterChatRequest } from '../types/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { getHandlerForModel } from '../handlers/router.js';
import { ValidationError, toOpenRouterError, getStatusCodeFromError } from '../utils/errors.js';
import { logRequest, logResponse, logError } from '../utils/logger.js';
import { getHighPrecisionTimestamp } from '../utils/id-generator.js';

/**
 * Validate chat completion request body
 */
export function validateChatRequest(body: unknown): asserts body is OpenRouterChatRequest {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const req = body as Partial<OpenRouterChatRequest>;

  if (!req.model || typeof req.model !== 'string') {
    throw new ValidationError('Missing or invalid required field: model', 'model');
  }

  if (!req.messages || !Array.isArray(req.messages)) {
    throw new ValidationError('Missing or invalid required field: messages', 'messages');
  }

  if (req.messages.length === 0) {
    throw new ValidationError('Messages array cannot be empty', 'messages');
  }

  // Validate message structure
  for (let i = 0; i < req.messages.length; i++) {
    const msg = req.messages[i];
    if (!msg || typeof msg !== 'object') {
      throw new ValidationError(`Invalid message at index ${i}`, 'messages');
    }
    if (!msg.role || typeof msg.role !== 'string') {
      throw new ValidationError(`Missing or invalid role at message index ${i}`, 'messages');
    }
    if (!msg.content || typeof msg.content !== 'string') {
      throw new ValidationError(`Missing or invalid content at message index ${i}`, 'messages');
    }
  }

  // Validate optional parameters
  if (req.temperature !== undefined && typeof req.temperature !== 'number') {
    throw new ValidationError('Invalid parameter type: temperature must be a number', 'temperature');
  }

  if (req.max_tokens !== undefined && typeof req.max_tokens !== 'number') {
    throw new ValidationError('Invalid parameter type: max_tokens must be a number', 'max_tokens');
  }

  if (req.stream !== undefined && typeof req.stream !== 'boolean') {
    throw new ValidationError('Invalid parameter type: stream must be a boolean', 'stream');
  }
}

/**
 * Handle streaming response
 */
async function handleStreamingResponse(
  reply: FastifyReply,
  streamGenerator: AsyncIterable<string>
): Promise<void> {
  // Set SSE headers
  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  try {
    for await (const chunk of streamGenerator) {
      reply.raw.write(chunk);
    }
  } catch (error) {
    // Log error but stream already started, can't send error response
    logError(error as Error, reply.request.id);
  } finally {
    reply.raw.end();
  }
}

/**
 * Chat completions endpoint handler
 */
async function chatCompletionsHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const startTime = getHighPrecisionTimestamp();
  const requestId = request.id;

  try {
    // Validate request body
    validateChatRequest(request.body);
    const chatRequest = request.body as OpenRouterChatRequest;

    // Add requestId to request for logging
    chatRequest.requestId = requestId;

    const streaming = chatRequest.stream || false;

    // Log request
    logRequest(requestId, request.method, request.url, chatRequest.model, streaming);

    // Get appropriate handler for model
    const handler = getHandlerForModel(chatRequest.model);

    // Handle chat completion
    const result = await handler.handleChatCompletion(chatRequest, streaming);

    if (streaming) {
      // Handle streaming response
      await handleStreamingResponse(reply, result as AsyncIterable<string>);

      // Log response
      const duration = getHighPrecisionTimestamp() - startTime;
      logResponse(requestId, 200, duration, chatRequest.model);
    } else {
      // Handle non-streaming response
      const duration = getHighPrecisionTimestamp() - startTime;
      logResponse(requestId, 200, duration, chatRequest.model);

      return reply.status(200).send(result);
    }
  } catch (error) {
    // Log error
    logError(error as Error, requestId);

    // Get status code and transform to OpenRouter error
    const statusCode = getStatusCodeFromError(error);
    const errorResponse = toOpenRouterError(error);

    // Calculate duration
    const duration = getHighPrecisionTimestamp() - startTime;
    logResponse(requestId, statusCode, duration);

    return reply.status(statusCode).send(errorResponse);
  }
}

/**
 * Register chat completions routes
 */
export async function registerChatRoutes(fastify: FastifyInstance): Promise<void> {
  // POST /v1/chat/completions
  fastify.post(
    '/v1/chat/completions',
    {
      preHandler: authMiddleware,
      schema: {
        description: 'Create a chat completion',
        tags: ['chat'],
        body: {
          type: 'object',
          required: ['model', 'messages'],
          properties: {
            model: { type: 'string', description: 'Model to use for completion' },
            messages: {
              type: 'array',
              description: 'Array of messages',
              items: {
                type: 'object',
                required: ['role', 'content'],
                properties: {
                  role: { type: 'string', enum: ['system', 'user', 'assistant'] },
                  content: { type: 'string' },
                },
              },
            },
            max_tokens: { type: 'number', description: 'Maximum tokens to generate' },
            temperature: { type: 'number', description: 'Sampling temperature (0-2)' },
            top_p: { type: 'number', description: 'Nucleus sampling parameter (0-1)' },
            frequency_penalty: { type: 'number', description: 'Frequency penalty (-2 to 2)' },
            presence_penalty: { type: 'number', description: 'Presence penalty (-2 to 2)' },
            stream: { type: 'boolean', description: 'Enable streaming' },
            reasoning_effort: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              description: 'Reasoning effort for GPT-5 models',
            },
          },
        },
      },
    },
    chatCompletionsHandler
  );
}
