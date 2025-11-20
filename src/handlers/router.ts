/**
 * Model router - routes requests to appropriate handler
 */

import type { ModelHandler, SupportedModels } from '../types/index.js';
import { ModelNotFoundError } from '../utils/errors.js';
import { claudeHandler } from './claude.js';
import { gpt5ProHandler } from './gpt5-pro.js';
import { gpt51Handler } from './gpt51.js';

/**
 * Model name mapping (supports variations and aliases)
 */
const MODEL_MAPPING: Record<string, SupportedModels> = {
  'claude-sonnet-4-5': 'claude-sonnet-4-5',
  'claude-sonnet-4.5': 'claude-sonnet-4-5',
  'gpt-5-pro': 'gpt-5-pro',
  'gpt5-pro': 'gpt-5-pro',
  'gpt-5.1': 'gpt-5.1',
  'gpt51': 'gpt-5.1',
};

/**
 * Handler registry
 */
const HANDLER_REGISTRY: Record<SupportedModels, ModelHandler> = {
  'claude-sonnet-4-5': claudeHandler,
  'gpt-5-pro': gpt5ProHandler,
  'gpt-5.1': gpt51Handler,
};

/**
 * Get handler for the specified model
 * @throws {ModelNotFoundError} if model is not supported
 */
export function getHandlerForModel(modelName: string): ModelHandler {
  // Normalize model name
  const normalizedModel = modelName.toLowerCase().trim();

  // Look up canonical model name
  const canonicalModel = MODEL_MAPPING[normalizedModel];

  if (!canonicalModel) {
    throw new ModelNotFoundError(modelName);
  }

  // Get handler from registry
  const handler = HANDLER_REGISTRY[canonicalModel];

  if (!handler) {
    // This shouldn't happen unless there's a programming error
    throw new Error(`Handler not found for model: ${canonicalModel}`);
  }

  return handler;
}

/**
 * Get list of all supported models
 */
export function getSupportedModels(): SupportedModels[] {
  return Object.keys(HANDLER_REGISTRY) as SupportedModels[];
}

/**
 * Check if a model is supported
 */
export function isModelSupported(modelName: string): boolean {
  const normalizedModel = modelName.toLowerCase().trim();
  return normalizedModel in MODEL_MAPPING;
}

/**
 * Get canonical model name from any alias
 */
export function getCanonicalModelName(modelName: string): SupportedModels | null {
  const normalizedModel = modelName.toLowerCase().trim();
  return MODEL_MAPPING[normalizedModel] || null;
}
