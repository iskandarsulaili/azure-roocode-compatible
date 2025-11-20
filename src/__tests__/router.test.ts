/**
 * Model router tests
 */

import { describe, it, expect, beforeAll } from 'vitest';

describe('Model Router', () => {
  let getHandlerForModel: any;
  let isModelSupported: any;
  let getCanonicalModelName: any;
  let getSupportedModels: any;
  let ModelNotFoundError: any;

  beforeAll(async () => {
    const routerModule = await import('../handlers/router.js');
    const errorsModule = await import('../utils/errors.js');

    getHandlerForModel = routerModule.getHandlerForModel;
    isModelSupported = routerModule.isModelSupported;
    getCanonicalModelName = routerModule.getCanonicalModelName;
    getSupportedModels = routerModule.getSupportedModels;
    ModelNotFoundError = errorsModule.ModelNotFoundError;
  });

  describe('getHandlerForModel', () => {
    it('should return handler for claude-sonnet-4-5', () => {
      const handler = getHandlerForModel('claude-sonnet-4-5');
      expect(handler).toBeDefined();
      expect(handler.handleChatCompletion).toBeInstanceOf(Function);
    });

    it('should return handler for gpt-5-pro', () => {
      const handler = getHandlerForModel('gpt-5-pro');
      expect(handler).toBeDefined();
      expect(handler.handleChatCompletion).toBeInstanceOf(Function);
    });

    it('should return handler for gpt-5.1', () => {
      const handler = getHandlerForModel('gpt-5.1');
      expect(handler).toBeDefined();
      expect(handler.handleChatCompletion).toBeInstanceOf(Function);
    });

    it('should handle model name variations (case insensitive)', () => {
      const handler1 = getHandlerForModel('CLAUDE-SONNET-4-5');
      const handler2 = getHandlerForModel('Claude-Sonnet-4-5');
      expect(handler1).toBeDefined();
      expect(handler2).toBeDefined();
    });

    it('should throw ModelNotFoundError for unknown model', () => {
      expect(() => getHandlerForModel('unknown-model')).toThrow(ModelNotFoundError);
    });

    it('should throw ModelNotFoundError with descriptive message', () => {
      try {
        getHandlerForModel('invalid-model');
      } catch (error) {
        expect(error).toBeInstanceOf(ModelNotFoundError);
        const modelError = error as any;
        expect(modelError.message).toContain('invalid-model');
        expect(modelError.message).toContain('not supported');
      }
    });
  });

  describe('isModelSupported', () => {
    it('should return true for supported models', () => {
      expect(isModelSupported('claude-sonnet-4-5')).toBe(true);
      expect(isModelSupported('gpt-5-pro')).toBe(true);
      expect(isModelSupported('gpt-5.1')).toBe(true);
    });

    it('should return false for unsupported models', () => {
      expect(isModelSupported('unknown-model')).toBe(false);
      expect(isModelSupported('')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(isModelSupported('CLAUDE-SONNET-4-5')).toBe(true);
      expect(isModelSupported('GPT-5-PRO')).toBe(true);
    });
  });

  describe('getCanonicalModelName', () => {
    it('should return canonical name for valid model', () => {
      expect(getCanonicalModelName('claude-sonnet-4-5')).toBe('claude-sonnet-4-5');
      expect(getCanonicalModelName('gpt-5-pro')).toBe('gpt-5-pro');
      expect(getCanonicalModelName('gpt-5.1')).toBe('gpt-5.1');
    });

    it('should handle aliases', () => {
      expect(getCanonicalModelName('claude-sonnet-4.5')).toBe('claude-sonnet-4-5');
      expect(getCanonicalModelName('gpt5-pro')).toBe('gpt-5-pro');
      expect(getCanonicalModelName('gpt51')).toBe('gpt-5.1');
    });

    it('should return null for unknown model', () => {
      expect(getCanonicalModelName('unknown-model')).toBeNull();
    });

    it('should be case insensitive', () => {
      expect(getCanonicalModelName('CLAUDE-SONNET-4-5')).toBe('claude-sonnet-4-5');
    });
  });

  describe('getSupportedModels', () => {
    it('should return list of all supported models', () => {
      const models = getSupportedModels();
      expect(models).toContain('claude-sonnet-4-5');
      expect(models).toContain('gpt-5-pro');
      expect(models).toContain('gpt-5.1');
      expect(models).toHaveLength(3);
    });
  });
});
