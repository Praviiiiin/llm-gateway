import { Injectable } from '@nestjs/common';
import { ProviderSelectorService } from 'src/providers/provider-selector.service';
import { LlmRequestsService } from 'src/llm-requests/llm-requests.service';
import { FinalRequestStatus } from '../llm-requests/dto/update-llm-request.dto';
import { ProviderRegistryService } from 'src/providers/provider-registry.service';

@Injectable()
export class LlmGatewayService {
    constructor(
        private readonly providerSelector: ProviderSelectorService,
        private readonly providerRegistry: ProviderRegistryService,
        private readonly llmRequestsService: LlmRequestsService,
    ) {}

    async generate(prompt: string) {
        const provider = await this.providerSelector.selectProvider();

        const model = 'openai/gpt-oss-120b';

        const request = await this.llmRequestsService.createPendingRequest(
            model, 
            provider.id,
        );

        const startTime = Date.now();

        try{
            const adapter = this.providerRegistry.getAdapter(provider.name);
            const result = await adapter.generateResponse(prompt);

            const latencyMs = Date.now() - startTime;

            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.SUCCESS,
                inputTokens: result.usage?.prompt_tokens ?? 0,
                outputTokens: result.usage?.completion_tokens ?? 0,
                latencyMs, 
            });

            return {
                requestId: request.id,
                provider: provider.name,
                ...result,
            };
            
        } catch(error) {
            const latencyMs = Date.now() - startTime;

            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs,
                errorCode: error instanceof Error ? error.name : 'UNKNOWN_ERROR',
            });

            throw error;
        }
    }
}
