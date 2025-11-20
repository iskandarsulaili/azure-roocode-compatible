/**
 * Shared type definitions for the Azure-RooCode Compatible middleware
 */

// ============================================================================
// OpenRouter API Types (OpenAI-compatible)
// ============================================================================

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenRouterChatRequest {
  model: string;
  messages: OpenRouterMessage[];
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stream?: boolean;
  stop?: string | string[];
  n?: number;
  logprobs?: boolean;
  top_logprobs?: number;
  // Reasoning models specific
  reasoning_effort?: 'low' | 'medium' | 'high';
  // Request tracking
  requestId?: string;
  // Additional parameters
  [key: string]: unknown;
}

export interface OpenRouterChatResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenRouterStreamChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: 'assistant';
      content?: string;
    };
    finish_reason: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
  }>;
}

export interface OpenRouterErrorResponse {
  error: {
    message: string;
    type: string;
    code?: string;
    param?: string;
  };
}

// ============================================================================
// Anthropic Types (Azure AI Foundry)
// ============================================================================

export interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AnthropicMessagesRequest {
  model: string;
  messages: AnthropicMessage[];
  max_tokens: number;
  system?: string;
  temperature?: number;
  top_p?: number;
  top_k?: number;
  stream?: boolean;
  stop_sequences?: string[];
  metadata?: Record<string, unknown>;
}

export interface AnthropicMessagesResponse {
  id: string;
  type: 'message';
  role: 'assistant';
  content: Array<{
    type: 'text';
    text: string;
  }>;
  model: string;
  stop_reason: 'end_turn' | 'max_tokens' | 'stop_sequence' | null;
  stop_sequence?: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

export interface AnthropicStreamEvent {
  type:
    | 'message_start'
    | 'content_block_start'
    | 'content_block_delta'
    | 'content_block_stop'
    | 'message_delta'
    | 'message_stop'
    | 'ping'
    | 'error';
  [key: string]: unknown;
}

// ============================================================================
// Azure OpenAI Types (GPT-5-Pro and GPT-5.1)
// ============================================================================

export interface AzureOpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AzureOpenAIChatRequest {
  model: string;
  messages: AzureOpenAIMessage[];
  max_completion_tokens?: number;
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stream?: boolean;
  stop?: string | string[];
  n?: number;
  reasoning_effort?: 'low' | 'medium' | 'high' | 'minimal' | 'none';
  [key: string]: unknown;
}

export interface AzureOpenAIChatResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface AzureOpenAIStreamChunk {
  id: string;
  object: 'chat.completion.chunk';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: 'assistant';
      content?: string;
    };
    finish_reason: 'stop' | 'length' | 'content_filter' | 'tool_calls' | null;
  }>;
}

// ============================================================================
// Handler Types
// ============================================================================

export interface ModelHandler {
  handleChatCompletion(
    request: OpenRouterChatRequest,
    streaming: boolean
  ): Promise<OpenRouterChatResponse | AsyncIterable<string>>;
}

export type SupportedModels = 'claude-sonnet-4-5' | 'gpt-5-pro' | 'gpt-5.1';

// ============================================================================
// Configuration Types
// ============================================================================

export interface ServerConfig {
  port: number;
  env: 'development' | 'production' | 'test';
  middlewareApiKey: string;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export interface ClaudeConfig {
  endpoint: string;
  apiKey: string;
  deployment: string;
  apiVersion: string;
  defaults: {
    temperature: number;
    topP: number;
    topK: number;
    maxTokens: number;
  };
}

export interface GPT5ProConfig {
  endpoint: string;
  apiKey: string;
  defaults: {
    temperature: number;
    topP: number;
    maxCompletionTokens: number;
    frequencyPenalty: number;
    presencePenalty: number;
    reasoningEffort: 'low' | 'medium' | 'high';
  };
}

export interface GPT51Config {
  endpoint: string;
  apiKey: string;
  deployment: string;
  apiVersion: string;
  defaults: {
    temperature: number;
    topP: number;
    maxCompletionTokens: number;
    frequencyPenalty: number;
    presencePenalty: number;
    reasoningEffort: 'low' | 'medium' | 'high';
  };
}

export interface AppConfig {
  server: ServerConfig;
  claude: ClaudeConfig;
  gpt5Pro: GPT5ProConfig;
  gpt51: GPT51Config;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface RequestContext {
  requestId: string;
  timestamp: number;
  model: string;
}
