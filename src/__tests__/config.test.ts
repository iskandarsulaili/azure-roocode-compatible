/**
 * Configuration tests
 */

import { describe, it, expect, beforeEach } from 'vitest';

describe('Configuration', () => {
  beforeEach(() => {
    // Tests run with setup.ts environment
  });

  it('should load server configuration from environment', async () => {
    const { config } = await import('../config/index.js');
    
    expect(config.server.port).toBe(3001);
    expect(config.server.env).toBe('test');
    expect(config.server.middlewareApiKey).toBe('test-api-key');
    expect(config.server.logLevel).toBe('error');
  });

  it('should load Claude configuration', async () => {
    const { config } = await import('../config/index.js');
    
    expect(config.claude.endpoint).toBe('https://test.azure.com/anthropic/');
    expect(config.claude.apiKey).toBe('test-claude-key');
    expect(config.claude.deployment).toBe('claude-sonnet-4-5');
    expect(config.claude.apiVersion).toBe('2023-06-01');
  });

  it('should load GPT-5-Pro configuration', async () => {
    const { config } = await import('../config/index.js');
    
    expect(config.gpt5Pro.endpoint).toBe('https://test-gpt5pro.azure.com/');
    expect(config.gpt5Pro.apiKey).toBe('test-gpt5pro-key');
  });

  it('should load GPT-5.1 configuration', async () => {
    const { config } = await import('../config/index.js');
    
    expect(config.gpt51.endpoint).toBe('https://test-gpt51.azure.com');
    expect(config.gpt51.apiKey).toBe('test-gpt51-key');
    expect(config.gpt51.deployment).toBe('gpt-5.1');
    expect(config.gpt51.apiVersion).toBe('2025-01-01-preview');
  });

  it('should have default parameters config', async () => {
    const { config } = await import('../config/index.js');
    
    expect(config.claude.defaults.temperature).toBeGreaterThanOrEqual(0);
    expect(config.claude.defaults.topP).toBeGreaterThanOrEqual(0);
    expect(config.claude.defaults.maxTokens).toBeGreaterThan(0);
  });
});
