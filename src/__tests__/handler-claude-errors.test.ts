import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockRequest } from './setup.js';

describe('Claude Handler Errors', () => {
    let claudeHandler: any;
    let handleClaudeStream: any;
    let mockCreate: any;

    beforeEach(async () => {
        vi.resetModules();
        
        // Mock config
        vi.doMock('../config/index.js', () => ({
            config: {
                claude: { endpoint: 'https://test', apiKey: 'key', version: 'v1', defaults: {} },
                server: { logLevel: 'silent' },
            },
        }));

        mockCreate = vi.fn();
        vi.doMock('@anthropic-ai/foundry-sdk', () => ({
            default: vi.fn(() => ({
                messages: {
                    create: mockCreate,
                },
            })),
        }));

        const mod = await import('../handlers/claude.js');
        claudeHandler = mod.claudeHandler;
        handleClaudeStream = mod.handleClaudeStream;
    });

    it('should handle non-Error throw in handler', async () => {
        mockCreate.mockRejectedValue('String error');
        const req = createMockRequest();
        await expect(claudeHandler.handleChatCompletion(req, false)).rejects.toThrow('Unknown Claude API error');
    });

    it('should handle non-Error throw in stream', async () => {
        const mockStream = {
            [Symbol.asyncIterator]: async function* () {
                throw 'String error';
            },
        };
        
        await expect(async () => {
            const stream = handleClaudeStream(mockStream as any, 'claude', 'id', 'req-id');
            for await (const _ of stream) {}
        }).rejects.toBe('String error');
    });
});
