import { Injectable } from '@nestjs/common';
import { ProviderSelectorService } from 'src/providers/provider-selector.service';
import { LlmRequestsService } from 'src/llm-requests/llm-requests.service';
import { FinalRequestStatus } from '../llm-requests/dto/update-llm-request.dto';
import { ProviderRegistryService } from 'src/providers/provider-registry.service';
import { ServiceUnavailableException } from '@nestjs/common';

@Injectable()
export class LlmGatewayService {
    private readonly providerModels: Record<string, string> = {
        groq: 'openai/gpt-oss-120b',
        gemini: 'gemini-3.5-flash-lite',
    };

    constructor(
        private readonly providerSelector: ProviderSelectorService,
        private readonly providerRegistry: ProviderRegistryService,
        private readonly llmRequestsService: LlmRequestsService,
    ) {}

    async generate(prompt: string) {
    const primaryProvider = await this.providerSelector.selectProvider();

    const request = await this.llmRequestsService.createPendingRequest(
        this.providerModels[primaryProvider.name],
        primaryProvider.id,
    );

    const startTime = Date.now();

    try {
        const primaryResult = await this.executeProvider(
            primaryProvider.name,
            prompt,
        );

        const latencyMs = Date.now() - startTime;

        await this.llmRequestsService.updateRequest(request.id, {
            status: FinalRequestStatus.SUCCESS,
            inputTokens: primaryResult.result.usage?.prompt_tokens ?? 0,
            outputTokens: primaryResult.result.usage?.completion_tokens ?? 0,
            latencyMs,
        });

        return {
            requestId: request.id,
            provider: primaryProvider.name,
            ...primaryResult.result,
        };

    } catch (primaryError) {
        const fallbackProvider =
            await this.providerSelector.selectFallbackProvider(
                primaryProvider.id,
            );

        if (!fallbackProvider) {
            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs: Date.now() - startTime,
                errorCode: 'ALL_PROVIDERS_FAILED',
            });

            throw new ServiceUnavailableException(
                'All available LLM providers failed',
            );
        }

        try {
            const fallbackResult = await this.executeProvider(
                fallbackProvider.name,
                prompt,
            );

            const latencyMs = Date.now() - startTime;

            await this.llmRequestsService.updateRequest(request.id, {
                providerId: fallbackProvider.id,
                status: FinalRequestStatus.SUCCESS,
                inputTokens: fallbackResult.result.usage?.prompt_tokens ?? 0,
                outputTokens: fallbackResult.result.usage?.completion_tokens ?? 0,
                latencyMs,
            });

            return {
                requestId: request.id,
                provider: fallbackProvider.name,
                ...fallbackResult.result,
            };

        } catch (fallbackError) {
            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs: Date.now() - startTime,
                errorCode: 'ALL_PROVIDERS_FAILED',
            });

            throw new ServiceUnavailableException(
                'All available LLM providers failed',
            );
        }
    }
}

    private async executeProvider(
        providerName: string,
        prompt: string,
    ) {
        const model = this.providerModels[providerName];

        if(!model) {
            throw new ServiceUnavailableException(
                `No model configured for the provider: ${providerName}`,
            );
        }

        const adapter = this.providerRegistry.getAdapter(providerName);

        return {
            model,
            result: await adapter.generateResponse(prompt, model)
        };
    }
}
