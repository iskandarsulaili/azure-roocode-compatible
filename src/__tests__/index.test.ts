import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Fastify from 'fastify';

// Mock dependencies
const mockFastifyInstance = {
  register: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
  setErrorHandler: vi.fn(),
  listen: vi.fn(),
  close: vi.fn(),
  ready: vi.fn(),
};

vi.mock('fastify', () => {
  return {
    default: vi.fn(() => mockFastifyInstance),
  };
});

vi.mock('../routes/chat.js', () => ({
  registerChatRoutes: vi.fn(),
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

describe('Server Entry Point', () => {
  let serverModule: any;
  
  beforeEach(async () => {
    vi.clearAllMocks();
    serverModule = await import('../index.js');
  });

  it('should create server and register routes', async () => {
    const fastify = await serverModule.createServer();
    expect(fastify).toBe(mockFastifyInstance);
    expect(Fastify).toHaveBeenCalled();
    expect(mockFastifyInstance.register).toHaveBeenCalled(); // CORS
    expect(mockFastifyInstance.get).toHaveBeenCalledWith('/health', expect.any(Function));
    expect(mockFastifyInstance.get).toHaveBeenCalledWith('/', expect.any(Function));
    expect(mockFastifyInstance.setErrorHandler).toHaveBeenCalled();
  });

  it('should start server', async () => {
    const processOnSpy = vi.spyOn(process, 'on').mockImplementation(() => process);
    const processExitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);
    const loggerInfoSpy = vi.spyOn(console, 'log'); // Mock logger? No, logger is imported.

    await serverModule.start();
    
    expect(mockFastifyInstance.listen).toHaveBeenCalledWith({
      port: 3000,
      host: '0.0.0.0',
    });
    
    processOnSpy.mockRestore();
    processExitSpy.mockRestore();
  });

  it('should handle startup error', async () => {
    mockFastifyInstance.listen.mockRejectedValueOnce(new Error('Startup failed'));
    const processExitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);
    
    await serverModule.start();
    
    expect(processExitSpy).toHaveBeenCalledWith(1);
    processExitSpy.mockRestore();
  });
});
