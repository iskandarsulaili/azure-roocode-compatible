/**
 * Authentication middleware for Fastify
 */

import type { FastifyRequest } from 'fastify';
import { config } from '../config/index.js';
import { AuthenticationError } from '../utils/errors.js';
import logger from '../utils/logger.js';

/**
 * Extract Bearer token from Authorization header
 */
function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1] || null;
}

/**
 * Authentication hook for Fastify
 */
export async function authMiddleware(request: FastifyRequest): Promise<void> {
  try {
    const authHeader = request.headers.authorization;
    const token = extractBearerToken(authHeader);

    if (!token) {
      logger.warn({
        requestId: request.id,
        ip: request.ip,
        message: 'Missing or invalid Authorization header',
      });
      throw new AuthenticationError('Missing or invalid Authorization header format');
    }

    // Compare with configured middleware API key
    if (token !== config.server.middlewareApiKey) {
      logger.warn({
        requestId: request.id,
        ip: request.ip,
        message: 'Invalid API key',
      });
      throw new AuthenticationError('Invalid API key');
    }

    // Authentication successful
    logger.debug({
      requestId: request.id,
      message: 'Authentication successful',
    });
  } catch (error) {
    // Re-throw authentication errors
    if (error instanceof AuthenticationError) {
      throw error;
    }

    // Wrap unexpected errors
    logger.error({
      requestId: request.id,
      error,
      message: 'Unexpected error in authentication',
    });
    throw new AuthenticationError('Authentication failed');
  }
}
