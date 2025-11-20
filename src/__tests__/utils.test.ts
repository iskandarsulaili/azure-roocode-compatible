/**
 * Utility tests
 */

import { describe, it, expect } from 'vitest';
import { generateChatCompletionId, generateRequestId, getCurrentTimestamp } from '../utils/id-generator.js';

describe('ID Generator', () => {
  describe('generateChatCompletionId', () => {
    it('should generate ID with chatcmpl- prefix', () => {
      const id = generateChatCompletionId();
      expect(id).toMatch(/^chatcmpl-/);
    });

    it('should generate unique IDs', () => {
      const id1 = generateChatCompletionId();
      const id2 = generateChatCompletionId();
      expect(id1).not.toBe(id2);
    });

    it('should generate non-empty suffix', () => {
      const id = generateChatCompletionId();
      expect(id.length).toBeGreaterThan('chatcmpl-'.length);
    });
  });

  describe('generateRequestId', () => {
    it('should generate ID with req- prefix', () => {
      const id = generateRequestId();
      expect(id).toMatch(/^req-/);
    });

    it('should generate unique IDs', () => {
      const id1 = generateRequestId();
      const id2 = generateRequestId();
      expect(id1).not.toBe(id2);
    });
  });

  describe('getCurrentTimestamp', () => {
    it('should return Unix timestamp in seconds', () => {
      const timestamp = getCurrentTimestamp();
      expect(timestamp).toBeGreaterThan(1600000000); // After 2020
      expect(timestamp).toBeLessThan(2000000000); // Before 2033
    });

    it('should return integer timestamp', () => {
      const timestamp = getCurrentTimestamp();
      expect(Number.isInteger(timestamp)).toBe(true);
    });

    it('should return current time', () => {
      const before = Math.floor(Date.now() / 1000);
      const timestamp = getCurrentTimestamp();
      const after = Math.floor(Date.now() / 1000);
      
      expect(timestamp).toBeGreaterThanOrEqual(before);
      expect(timestamp).toBeLessThanOrEqual(after);
    });
  });
});
