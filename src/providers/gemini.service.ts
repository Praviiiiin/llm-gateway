import { Injectable } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import { LlmProviderAdapter } from './interfaces/llm-provider.interface';

@Injectable()
export class GeminiService implements LlmProviderAdapter{
    private readonly gemini: GoogleGenAI;

    constructor() {
        const apiKey = process.env.GEMINI_API_KEY;

        if(!apiKey) {
            throw new Error('GEMINI_API_KEY is not defined');
        }

        this.gemini = new GoogleGenAI({ apiKey });
    }

    async generateResponse(prompt: string) {
        const result = await this.gemini.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: prompt
        });

        return {
            response: result.text ?? null,
            model: 'gemini-3.5-flash-lite',
            usage: result.usageMetadata
                ? {
                    prompt_tokens: result.usageMetadata.promptTokenCount,
                    completion_tokens: result.usageMetadata.candidatesTokenCount,
                }
                : undefined,
        };
    }

    async checkHealth(): Promise<boolean> {
        try {
            await this.gemini.models.generateContent({
                model: 'gemini-3.5-flash-lite',
                contents: 'Reply with OK.'
            })

            return true;
        } catch {
            return false;
        }
    }
}
