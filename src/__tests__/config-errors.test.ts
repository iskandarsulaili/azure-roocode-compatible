import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('Configuration Errors', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should throw error if MIDDLEWARE_API_KEY is missing', async () => {
    delete process.env.MIDDLEWARE_API_KEY;
    await expect(import('../config/index.js')).rejects.toThrow('Missing required environment variable: MIDDLEWARE_API_KEY');
  });

  it('should throw error for invalid number', async () => {
    process.env.PORT = 'invalid';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid number for environment variable PORT');
  });

  it('should throw error for invalid port range', async () => {
    process.env.PORT = '70000';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid port number');
  });

  it('should throw error for invalid temperature', async () => {
    process.env.CLAUDE_DEFAULT_TEMPERATURE = '3.0';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid temperature for Claude');
  });

  it('should throw error for invalid URL', async () => {
    process.env.CLAUDE_ENDPOINT = 'not-a-url';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid endpoint URL for Claude');
  });

  it('should throw error for invalid penalty', async () => {
    process.env.GPT5PRO_DEFAULT_FREQUENCY_PENALTY = '3.0';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid frequency_penalty for GPT-5-Pro');
  });

  it('should throw error for invalid top_p', async () => {
    process.env.CLAUDE_DEFAULT_TOP_P = '2.0';
    await expect(import('../config/index.js')).rejects.toThrow('Invalid top_p for Claude');
  });

  it('should rethrow non-Error objects', async () => {
    const originalParseFloat = Number.parseFloat;
    // @ts-ignore
    Number.parseFloat = vi.fn(() => { throw 'String error'; });
    
    process.env.PORT = '123'; // Ensure it calls parseFloat
    
    try {
      await expect(import('../config/index.js')).rejects.toBe('String error');
    } finally {
      Number.parseFloat = originalParseFloat;
    }
  });
});
