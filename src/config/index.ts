/**
 * Configuration loader and validator for Azure-RooCode Compatible middleware
 */

import dotenv from 'dotenv';
import type {
  AppConfig,
  ServerConfig,
  ClaudeConfig,
  GPT5ProConfig,
  GPT51Config,
} from '../types/index.js';

// Load environment variables
dotenv.config();

/**
 * Get required environment variable or throw error
 */
function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Get optional environment variable with default value
 */
function getOptionalEnv(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

/**
 * Parse number from environment variable with default
 */
function getNumberEnv(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;
  const parsed = Number.parseFloat(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid number for environment variable ${key}: ${value}`);
  }
  return parsed;
}

/**
 * Validate configuration values
 */
function validateConfig(config: AppConfig): void {
  // Validate port
  if (config.server.port < 1 || config.server.port > 65535) {
    throw new Error(`Invalid port number: ${config.server.port}`);
  }

  // Validate temperature ranges
  const validateTemperature = (temp: number, model: string) => {
    if (temp < 0 || temp > 2) {
      throw new Error(`Invalid temperature for ${model}: ${temp}. Must be between 0 and 2.`);
    }
  };

  validateTemperature(config.claude.defaults.temperature, 'Claude');
  validateTemperature(config.gpt5Pro.defaults.temperature, 'GPT-5-Pro');
  validateTemperature(config.gpt51.defaults.temperature, 'GPT-5.1');

  // Validate top_p ranges
  const validateTopP = (topP: number, model: string) => {
    if (topP < 0 || topP > 1) {
      throw new Error(`Invalid top_p for ${model}: ${topP}. Must be between 0 and 1.`);
    }
  };

  validateTopP(config.claude.defaults.topP, 'Claude');
  validateTopP(config.gpt5Pro.defaults.topP, 'GPT-5-Pro');
  validateTopP(config.gpt51.defaults.topP, 'GPT-5.1');

  // Validate penalty ranges
  const validatePenalty = (penalty: number, type: string, model: string) => {
    if (penalty < -2 || penalty > 2) {
      throw new Error(
        `Invalid ${type} for ${model}: ${penalty}. Must be between -2 and 2.`
      );
    }
  };

  validatePenalty(config.gpt5Pro.defaults.frequencyPenalty, 'frequency_penalty', 'GPT-5-Pro');
  validatePenalty(config.gpt5Pro.defaults.presencePenalty, 'presence_penalty', 'GPT-5-Pro');
  validatePenalty(config.gpt51.defaults.frequencyPenalty, 'frequency_penalty', 'GPT-5.1');
  validatePenalty(config.gpt51.defaults.presencePenalty, 'presence_penalty', 'GPT-5.1');

  // Validate URLs
  const validateUrl = (url: string, model: string) => {
    try {
      new URL(url);
    } catch {
      throw new Error(`Invalid endpoint URL for ${model}: ${url}`);
    }
  };

  validateUrl(config.claude.endpoint, 'Claude');
  validateUrl(config.gpt5Pro.endpoint, 'GPT-5-Pro');
  validateUrl(config.gpt51.endpoint, 'GPT-5.1');
}

/**
 * Load server configuration
 */
function loadServerConfig(): ServerConfig {
  return {
    port: getNumberEnv('PORT', 3000),
    env: (getOptionalEnv('NODE_ENV', 'development') as ServerConfig['env']),
    middlewareApiKey: getRequiredEnv('MIDDLEWARE_API_KEY'),
    logLevel: (getOptionalEnv('LOG_LEVEL', 'info') as ServerConfig['logLevel']),
  };
}

/**
 * Load Claude configuration
 */
function loadClaudeConfig(): ClaudeConfig {
  return {
    endpoint: getRequiredEnv('CLAUDE_ENDPOINT'),
    apiKey: getRequiredEnv('CLAUDE_API_KEY'),
    deployment: getRequiredEnv('CLAUDE_DEPLOYMENT'),
    apiVersion: getRequiredEnv('CLAUDE_API_VERSION'),
    defaults: {
      temperature: getNumberEnv('CLAUDE_DEFAULT_TEMPERATURE', 1.0),
      topP: getNumberEnv('CLAUDE_DEFAULT_TOP_P', 1.0),
      topK: getNumberEnv('CLAUDE_DEFAULT_TOP_K', 40),
      maxTokens: getNumberEnv('CLAUDE_DEFAULT_MAX_TOKENS', 4096),
    },
  };
}

/**
 * Load GPT-5-Pro configuration
 */
function loadGPT5ProConfig(): GPT5ProConfig {
  return {
    endpoint: getRequiredEnv('GPT5PRO_ENDPOINT'),
    apiKey: getRequiredEnv('GPT5PRO_API_KEY'),
    defaults: {
      temperature: getNumberEnv('GPT5PRO_DEFAULT_TEMPERATURE', 1.0),
      topP: getNumberEnv('GPT5PRO_DEFAULT_TOP_P', 1.0),
      maxCompletionTokens: getNumberEnv('GPT5PRO_DEFAULT_MAX_COMPLETION_TOKENS', 4096),
      frequencyPenalty: getNumberEnv('GPT5PRO_DEFAULT_FREQUENCY_PENALTY', 0.0),
      presencePenalty: getNumberEnv('GPT5PRO_DEFAULT_PRESENCE_PENALTY', 0.0),
      reasoningEffort: (getOptionalEnv(
        'GPT5PRO_DEFAULT_REASONING_EFFORT',
        'medium'
      ) as GPT5ProConfig['defaults']['reasoningEffort']),
    },
  };
}

/**
 * Load GPT-5.1 configuration
 */
function loadGPT51Config(): GPT51Config {
  return {
    endpoint: getRequiredEnv('GPT51_ENDPOINT'),
    apiKey: getRequiredEnv('GPT51_API_KEY'),
    deployment: getRequiredEnv('GPT51_DEPLOYMENT'),
    apiVersion: getRequiredEnv('GPT51_API_VERSION'),
    defaults: {
      temperature: getNumberEnv('GPT51_DEFAULT_TEMPERATURE', 1.0),
      topP: getNumberEnv('GPT51_DEFAULT_TOP_P', 1.0),
      maxCompletionTokens: getNumberEnv('GPT51_DEFAULT_MAX_COMPLETION_TOKENS', 16384),
      frequencyPenalty: getNumberEnv('GPT51_DEFAULT_FREQUENCY_PENALTY', 0.0),
      presencePenalty: getNumberEnv('GPT51_DEFAULT_PRESENCE_PENALTY', 0.0),
      reasoningEffort: (getOptionalEnv(
        'GPT51_DEFAULT_REASONING_EFFORT',
        'medium'
      ) as GPT51Config['defaults']['reasoningEffort']),
    },
  };
}

/**
 * Load and validate complete application configuration
 */
function loadConfig(): AppConfig {
  try {
    const config: AppConfig = {
      server: loadServerConfig(),
      claude: loadClaudeConfig(),
      gpt5Pro: loadGPT5ProConfig(),
      gpt51: loadGPT51Config(),
    };

    // Validate configuration
    validateConfig(config);

    // Freeze config to prevent mutations
    return Object.freeze(config);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Configuration error: ${error.message}`);
    }
    throw error;
  }
}

// Export singleton config instance
export const config = loadConfig();

// Export config loader for testing
export { loadConfig };
