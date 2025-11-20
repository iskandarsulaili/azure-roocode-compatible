/**
 * Main server entry point for Azure-RooCode Compatible middleware
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config/index.js';
import { registerChatRoutes } from './routes/chat.js';
import { getSupportedModels } from './handlers/router.js';
import logger from './utils/logger.js';
import { toOpenRouterError, getStatusCodeFromError } from './utils/errors.js';

/**
 * Create and configure Fastify instance
 */
async function createServer() {
  const fastify = Fastify({
    logger: false, // We use our own logger
    genReqId: () => {
      // Use nanoid for request IDs
      return `req-${Math.random().toString(36).substring(7)}`;
    },
    requestTimeout: 300000, // 5 minutes for long-running requests
    bodyLimit: 10485760, // 10MB max request body
  });

  // Register CORS
  await fastify.register(cors, {
    origin: true, // Allow all origins (adjust for production)
    credentials: true,
  });

  // Health check endpoint (no auth required)
  fastify.get('/health', async () => {
    return {
      status: 'ok',
      service: 'azure-roocode-compatible',
      version: '1.0.0',
      models: getSupportedModels(),
    };
  });

  // Root endpoint
  fastify.get('/', async () => {
    return {
      service: 'Azure-RooCode Compatible Middleware',
      version: '1.0.0',
      description: 'OpenRouter-compatible API for Azure AI models',
      endpoints: {
        health: 'GET /health',
        chat: 'POST /v1/chat/completions',
      },
      models: getSupportedModels(),
      documentation: 'See README.md for detailed usage',
    };
  });

  // Register chat completions routes
  await registerChatRoutes(fastify);

  // Global error handler
  fastify.setErrorHandler((error: Error, request: any, reply: any) => {
    logger.error({
      requestId: request.id,
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name,
      },
      url: request.url,
      method: request.method,
    });

    const statusCode = getStatusCodeFromError(error);
    const errorResponse = toOpenRouterError(error);

    return reply.status(statusCode).send(errorResponse);
  });

  return fastify;
}

/**
 * Start the server
 */
async function start() {
  try {
    logger.info({
      message: 'Starting Azure-RooCode Compatible Middleware',
      config: {
        port: config.server.port,
        env: config.server.env,
        logLevel: config.server.logLevel,
        models: getSupportedModels(),
      },
    });

    const fastify = await createServer();

    await fastify.listen({
      port: config.server.port,
      host: '0.0.0.0', // Listen on all interfaces
    });

    logger.info({
      message: `Server listening on http://0.0.0.0:${config.server.port}`,
      models: getSupportedModels(),
    });

    // Graceful shutdown
    const signals: NodeJS.Signals[] = ['SIGTERM', 'SIGINT'];
    for (const signal of signals) {
      process.on(signal, async () => {
        logger.info({ message: `${signal} received, shutting down gracefully` });
        await fastify.close();
        logger.info({ message: 'Server closed' });
        process.exit(0);
      });
    }
  } catch (error) {
    logger.error({
      error,
      message: 'Failed to start server',
    });
    process.exit(1);
  }
}

// Start server if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  start();
}

export { createServer, start };
