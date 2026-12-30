import { Injectable } from '@nestjs/common';
import Groq from 'groq-sdk';
import { LlmProviderAdapter } from './interfaces/llm-provider.interface';

@Injectable()
export class GroqService implements LlmProviderAdapter{
    private readonly groq: Groq;

    constructor() {
        const apiKey = process.env.GROQ_API_KEY;

        if(!apiKey) {
            throw new Error('GROK API KEY is not defined');
        }

        this.groq = new Groq({
            apiKey: apiKey,
        })
    }

    async generateResponse(prompt: string, model: string) {
    try {
        const completion = await this.groq.chat.completions.create({
            messages: [
                {
                    role: 'user',
                    content: prompt
                },
            ],
            model,
        });

        return {
            response: completion.choices[0].message.content,
            model: completion.model,
            usage: completion.usage,
        };

    } catch (error) {
        console.error('Groq API Error:', error);

        if (error instanceof Error) {
            console.error('Error message:', error.message);
        }

        throw error;
    }
}

    async checkHealth(): Promise<boolean> {
        try{
            await this.groq.models.list();
            return true;
        } catch {
            return false;
        }
    }
}
