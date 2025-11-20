import { describe, it, expect, vi } from 'vitest';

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

import { validateChatRequest } from '../routes/chat.js';
import { ValidationError } from '../utils/errors.js';

describe('Chat Validation', () => {
  it('should validate valid request', () => {
    const req = {
      model: 'gpt-5-pro',
      messages: [{ role: 'user', content: 'hi' }],
    };
    expect(() => validateChatRequest(req)).not.toThrow();
  });

  it('should throw if body is not object', () => {
    expect(() => validateChatRequest(null)).toThrow('Request body must be a JSON object');
  });

  it('should throw if model is missing', () => {
    expect(() => validateChatRequest({ messages: [] })).toThrow('Missing or invalid required field: model');
  });

  it('should throw if messages is missing', () => {
    expect(() => validateChatRequest({ model: 'gpt' })).toThrow('Missing or invalid required field: messages');
  });

  it('should throw if messages is empty', () => {
    expect(() => validateChatRequest({ model: 'gpt', messages: [] })).toThrow('Messages array cannot be empty');
  });

  it('should throw if message content is missing', () => {
    expect(() => validateChatRequest({ 
        model: 'gpt', 
        messages: [{ role: 'user' }] 
    })).toThrow('Missing or invalid content at message index 0');
  });

  it('should throw if temperature is invalid type', () => {
    expect(() => validateChatRequest({ 
        model: 'gpt', 
        messages: [{ role: 'user', content: 'hi' }],
        temperature: '1' 
    } as any)).toThrow('Invalid parameter type: temperature must be a number');
  });

  it('should throw if max_tokens is invalid type', () => {
    expect(() => validateChatRequest({ 
        model: 'gpt', 
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: '100' 
    } as any)).toThrow('Invalid parameter type: max_tokens must be a number');
  });

  it('should throw if stream is invalid type', () => {
    expect(() => validateChatRequest({ 
        model: 'gpt', 
        messages: [{ role: 'user', content: 'hi' }],
        stream: 'true' 
    } as any)).toThrow('Invalid parameter type: stream must be a boolean');
  });
});
