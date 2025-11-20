/**
 * ID generation utilities for requests and responses
 */

import { nanoid } from 'nanoid';

/**
 * Generate a unique chat completion ID
 * Format: chatcmpl-<nanoid>
 */
export function generateChatCompletionId(): string {
  return `chatcmpl-${nanoid()}`;
}

/**
 * Generate a unique request tracking ID
 * Format: req-<nanoid>
 */
export function generateRequestId(): string {
  return `req-${nanoid()}`;
}

/**
 * Generate Unix timestamp in seconds
 */
export function getCurrentTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Generate high-precision timestamp for performance measurement
 */
export function getHighPrecisionTimestamp(): number {
  return performance.now();
}
