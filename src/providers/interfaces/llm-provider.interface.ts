export interface LlmProviderAdapter {
    generateResponse(prompt: string, model: string): Promise< {
        response: string | null;
        model: string;
        usage?: {
            prompt_tokens?: number;
            completion_tokens?: number;
        } | null;
    }>;

    checkHealth(): Promise<boolean>;
}