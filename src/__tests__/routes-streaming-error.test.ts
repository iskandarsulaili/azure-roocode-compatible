import { describe, it, expect, vi, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { registerChatRoutes } from '../routes/chat.js';

// Mock handler router
const mockHandler = {
  handleChatCompletion: vi.fn(),
};

vi.mock('../handlers/router.js', () => ({
  getHandlerForModel: vi.fn(() => mockHandler),
  getSupportedModels: vi.fn(() => ['test-model']),
}));

// Mock auth middleware to pass
vi.mock('../middleware/auth.js', () => ({
  authMiddleware: vi.fn().mockResolvedValue(undefined),
}));

// Mock config
vi.mock('../config/index.js', () => ({
  config: {
    server: {
      port: 3000,
      env: 'test',
      logLevel: 'silent',
    },
  },
}));

// Mock logger
const { mockLogger } = vi.hoisted(() => {
  const logger = {
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
    child: vi.fn().mockReturnThis(),
  };
  return { mockLogger: logger };
});

vi.mock('../utils/logger.js', () => {
  return {
    default: mockLogger,
    createRequestLogger: vi.fn(() => mockLogger),
    logRequest: vi.fn(),
    logResponse: vi.fn(),
    logError: vi.fn((err) => mockLogger.error({ error: err })),
  };
});

describe('Streaming Error Handling', () => {
  let fastify: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    fastify = Fastify();
    await registerChatRoutes(fastify);
  });

  it('should handle error during streaming', async () => {
    // Mock handler to return a stream that yields then throws
    const mockStream = {
      async *[Symbol.asyncIterator]() {
        yield 'data: {"choices":[]}\n\n';
        throw new Error('Stream failed mid-way');
      },
    };
    
    mockHandler.handleChatCompletion.mockResolvedValue(mockStream);

    const response = await fastify.inject({
      method: 'POST',
      url: '/v1/chat/completions',
      payload: {
        model: 'test-model',
        messages: [{ role: 'user', content: 'hi' }],
        stream: true,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('data: {"choices":[]}\n\n');
    
    // Verify logger.error was called, indicating the catch block was reached
    expect(mockLogger.error).toHaveBeenCalled();
  });
});
