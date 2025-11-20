# Azure-RooCode Compatible Middleware

OpenRouter-compatible middleware for Azure AI models, enabling Roo-Code to use Azure's Claude Sonnet 4.5, GPT-5-Pro, and GPT-5.1 models.

## Features

- 🔄 **OpenRouter-compatible API**: Drop-in replacement for OpenRouter API

- 🚀 **Multiple Azure Models**: Support for Claude Sonnet 4.5, GPT-5-Pro, and GPT-5.1
- 📡 **Streaming Support**: Full SSE streaming for real-time responses
- 🔐 **Secure**: API key authentication with automatic redaction in logs
- ⚡ **High Performance**: Built on Fastify 5.6+ for maximum throughput
- 📊 **Verbose Logging**: Comprehensive request/response logging with Pino
- 🧩 **Extensible**: Easy to add new Azure models
- � **Type-Safe**: Full TypeScript strict mode support

## Supported Models

| Model | ID | Provider | Notes |
|-------|-----|----------|-------|
| Claude Sonnet 4.5 | `claude-sonnet-4-5` | Anthropic via Azure AI Foundry | Best for complex reasoning |
| GPT-5-Pro | `gpt-5-pro` | Azure Serverless API | Fast and efficient |
| GPT-5.1 | `gpt-5.1` | Azure OpenAI | Latest OpenAI model |

## Installation

### Prerequisites

- Node.js >= 24.0.0
- Azure AI credentials for your desired models

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd azure-roocode-compatible
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your Azure  credentials
```

4. Build the project:
```bash
npm run build
```

5. Start the server:
```bash
npm start
```

For development with hot reload:
```bash
npm run dev
```

## Configuration

All configuration is done via environment variables. See `.env.example` for a complete template.

### Required Variables

#### Server Config
```bash
PORT=3000                                    # Server port
NODE_ENV=development                         # Environment (development/production)
MIDDLEWARE_API_KEY=your-secret-key-here      # Custom API key for Roo-Code
```

#### Claude Sonnet 4.5
```bash
CLAUDE_ENDPOINT=https://<your-azure>.services.ai.azure.com/anthropic/
CLAUDE_API_KEY=<your-azure-api-key>
CLAUDE_DEPLOYMENT=claude-sonnet-4-5
CLAUDE_API_VERSION=2023-06-01
```

#### GPT-5-Pro
```bash
GPT5PRO_ENDPOINT=<your-serverless-endpoint-url>
GPT5PRO_API_KEY=<your-azure-api-key>
```

#### GPT-5.1
```bash
GPT51_ENDPOINT=https://<your-azure>.cognitiveservices.azure.com
GPT51_API_KEY=<your-azure-api-key>
GPT51_DEPLOYMENT=gpt-5.1
GPT51_API_VERSION=2025-01-01-preview
```

### Optional Parameters

You can set default values for each model that will be used if not specified in requests:

```bash
# Claude defaults
CLAUDE_DEFAULT_TEMPERATURE=1.0
CLAUDE_DEFAULT_TOP_P=1.0
CLAUDE_DEFAULT_TOP_K=40
CLAUDE_DEFAULT_MAX_TOKENS=4096

# GPT-5-Pro defaults
GPT5PRO_DEFAULT_TEMPERATURE=1.0
GPT5PRO_DEFAULT_MAX_COMPLETION_TOKENS=4096
GPT5PRO_DEFAULT_REASONING_EFFORT=medium

# GPT-5.1 defaults
GPT51_DEFAULT_TEMPERATURE=1.0
GPT51_DEFAULT_MAX_COMPLETION_TOKENS=16384
GPT51_DEFAULT_REASONING_EFFORT=medium
```

## Usage

### Basic Usage

Once the server is running, you can make requests to `http://localhost:3000/v1/chat/completions`:

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer YOUR_MIDDLEWARE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "claude-sonnet-4-5",
    "messages": [
      {"role": "user", "content": "What is the capital of France?"}
    ],
    "max_tokens": 100
  }'
```

### Streaming

Enable streaming by setting `stream: true`:

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer YOUR_MIDDLEWARE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-5-pro",
    "messages": [
      {"role": "user", "content": "Count to 10"}
    ],
    "max_tokens": 100,
    "stream": true
  }'
```

### Using Different Models

Simply change the `model` parameter:

```javascript
// Claude Sonnet 4.5
{ "model": "claude-sonnet-4-5", ... }

// GPT-5-Pro
{ "model": "gpt-5-pro", ... }

// GPT-5.1
{ "model": "gpt-5.1", ... }
```

### Advanced Parameters

```json
{
  "model": "gpt-5.1",
  "messages": [
    {"role": "system", "content": "You are a helpful assistant."},
    {"role": "user", "content": "Explain quantum computing"}
  ],
  "max_tokens": 1000,
  "temperature": 0.7,
  "top_p": 0.9,
  "frequency_penalty": 0.5,
  "presence_penalty": 0.5,
  "reasoning_effort": "high",
  "stream": false
}
```

## Roo-Code Integration

To use this middleware with Roo-Code:

1. Start the middleware server
2. Configure Roo-Code to use the middleware endpoint:
   - Set Base URL: `http://localhost:3000`
   - Set API Key: Your `MIDDLEWARE_API_KEY`
3. Select model from supported models list

## API Reference

### POST /v1/chat/completions

Create a chat completion.

**Headers:**
- `Authorization`: Bearer token (your MIDDLEWARE_API_KEY)
- `Content-Type`: application/json

**Request Body:**
```typescript
{
  model: string;                // Required: Model ID
  messages: Array<{              // Required: Conversation messages
    role: "system" | "user" | "assistant";
    content: string;
  }>;
  max_tokens?: number;           // Maximum tokens to generate
  temperature?: number;          // Sampling temperature (0-2)
  top_p?: number;               // Nucleus sampling (0-1)
  frequency_penalty?: number;   // Frequency penalty (-2 to 2)
  presence_penalty?: number;    // Presence penalty (-2 to 2)
  stream?: boolean;             // Enable streaming
  reasoning_effort?: "low" | "medium" | "high";  // For GPT-5 models
}
```

**Response (Non-Streaming):**
```typescript
{
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: "assistant";
      content: string;
    };
    finish_reason: "stop" | "length" | "content_filter" | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}
```

**Response (Streaming):**
Server-Sent Events (SSE) format with `data:` prefix and `[DONE]` terminator.

### GET /health

Health check endpoint (no authentication required).

**Response:**
```json
{
  "status": "ok",
  "service": "azure-roocode-compatible",
  "version": "1.0.0",
  "models": ["claude-sonnet-4-5", "gpt-5-pro", "gpt-5.1"]
}
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Linting and Formatting

```bash
# Lint code
npm run lint

# Fix lint issues
npm run lint:fix

# Format code
npm run format
```

### Type Checking

```bash
npm run typecheck
```

## Architecture

```
┌─────────────┐
│             │
│  Roo-Code   │
│             │
└──────┬──────┘
       │ OpenRouter API
       │ (Custom API Key)
       ▼
┌──────────────────────────────────┐
│                                  │
│  Azure-RooCode Middleware        │
│                                  │
│  ┌────────────────────────────┐ │
│  │  OpenRouter-Compatible     │ │
│  │  API Endpoint              │ │
│  └────────────┬───────────────┘ │
│               │                  │
│  ┌────────────▼───────────────┐ │
│  │  Model Router              │ │
│  │  (Routes by model name)    │ │
│  └┬──────────┬────────────┬───┘ │
│   │          │            │     │
└───┼──────────┼────────────┼─────┘
    │          │            │
    ▼          ▼            ▼
┌───────┐  ┌───────┐  ┌────────┐
│Claude │  │GPT-5  │  │GPT-5.1 │
│Sonnet │  │Pro    │  │        │
│4.5    │  │       │  │        │
└───────┘  └───────┘  └────────┘
   │          │           │
   └─────┬────┴──────┬────┘
         │           │
         ▼           ▼
    ┌────────────────────┐
    │  Azure AI Services │
    └────────────────────┘
```

## Troubleshooting

### Common Issues

**Authentication Error (401)**
- Verify `MIDDLEWARE_API_KEY` matches in .env and request
- Check `Authorization: Bearer <token>` header format

**Model Not Found (400)**
- Ensure model name is correct (case-sensitive)
- Verify model is configured in .env

**Azure API Errors (500)**
- Check Azure endpoint URLs are correct
- Verify Azure API keys are valid
- Ensure deployments are active in Azure portal

**TypeScript Errors**
- Run `npm run typecheck` to identify issues
- Ensure all dependencies are installed

## Adding New Models

To add a new Azure model:

1. Add configuration to `.env`:
   ```bash
   NEWMODEL_ENDPOINT=<endpoint>
   NEWMODEL_API_KEY=<api-key>
   ```

2. Update `src/config/index.ts` to load new config

3. Create handler in `src/handlers/newmodel.ts`

4. Register handler in `src/handlers/router.ts`

5. Update types in `src/types/index.ts`

## Security

- API keys are automatically redacted from logs
- HTTPS recommended for production
- Rate limiting should be implemented for production use
- Consider firewall rules to restrict access

## License

MIT

## Support

For issues or questions:
- Check logs with `LOG_LEVEL=debug`
- Review Azure portal for deployment status
- Verify network connectivity to Azure endpoints
