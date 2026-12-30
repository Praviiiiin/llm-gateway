
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHash } from 'crypto';

import { ProviderSelectorService } from '../providers/provider-selector.service';
import { ProviderRegistryService } from '../providers/provider-registry.service';
import { LlmRequestsService } from '../llm-requests/llm-requests.service';
import { RedisService } from '../redis/redis.service';
import { FinalRequestStatus } from '../llm-requests/dto/update-llm-request.dto';
import { PricingService } from '../pricing/pricing.service';

interface ProviderResult {
    response: string | null;
    model: string;
    usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
    };
}

interface ProviderExecution {
    model: string;
    result: ProviderResult;
}

interface CachedResponse {
    provider: string;
    providerId: string;
    result: ProviderResult;
}

interface ProviderErrorWithUsage {
    usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
    };
}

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
        private readonly redisService: RedisService,
        private readonly pricingService: PricingService,
    ) {}

    async generate(prompt: string, apiKeyId: string) {
        const requestStartTime = Date.now();

        for (const model of Object.values(this.providerModels)) {
            const cacheKey = this.generateCacheKey(
                prompt,
                model,
                apiKeyId,
            );

            let cachedResponse: string | null = null;

            try {
                cachedResponse = await this.redisService.get(cacheKey);
            } catch {
                break;
            }

            if (!cachedResponse) {
                continue;
            }

            let cachedData: CachedResponse;

            try {
                cachedData = JSON.parse(cachedResponse) as CachedResponse;

                if (
                    !cachedData ||
                    typeof cachedData.provider !== 'string' ||
                    typeof cachedData.providerId !== 'string' ||
                    !cachedData.result ||
                    typeof cachedData.result.model !== 'string' ||
                    (
                        typeof cachedData.result.response !== 'string' &&
                        cachedData.result.response !== null
                    )
                ) {
                    throw new Error('Invalid cached response');
                }
            } catch {
                try {
                    await this.redisService.delete(cacheKey);
                } catch {
                }

                continue;
            }

            const request =
                await this.llmRequestsService.createPendingRequest(
                    model,
                    undefined,
                    apiKeyId,
                );

            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.SUCCESS,
                cacheHit: true,
                cachedFromProviderId: cachedData.providerId,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: 0,
            });

            return {
                requestId: request.id,
                provider: cachedData.provider,
                ...cachedData.result,
            };
        }

        const primaryProvider =
            await this.providerSelector.selectProvider();

        const primaryModel = this.providerModels[primaryProvider.name];

        if (!primaryModel) {
            throw new ServiceUnavailableException(
                `No model configured for provider: ${primaryProvider.name}`,
            );
        }

        const request =
            await this.llmRequestsService.createPendingRequest(
                primaryModel,
                primaryProvider.id,
                apiKeyId,
            );

        const primaryAttempt =
            await this.llmRequestsService.createAttempt(
                request.id,
                primaryProvider.id,
                primaryModel,
            );

        const primaryStartTime = Date.now();

        let primaryExecution: ProviderExecution | undefined;
        let primaryError: unknown;

        try {
            primaryExecution = await this.executeProvider(
                primaryProvider.name,
                prompt,
            );
        } catch (error) {
            primaryError = error;
        }

        if (primaryExecution) {
            const latencyMs = Date.now() - primaryStartTime;

            const inputTokens =
                primaryExecution.result.usage?.prompt_tokens ?? 0;

            const outputTokens =
                primaryExecution.result.usage?.completion_tokens ?? 0;

            const estimatedCost = this.pricingService.calculateCost(
                primaryExecution.model,
                inputTokens,
                outputTokens,
            );

            await this.llmRequestsService.updateAttempt(
                primaryAttempt.id,
                {
                    status: 'SUCCESS',
                    inputTokens,
                    outputTokens,
                    latencyMs,
                    estimatedCost,
                },
            );

            const totalRequestCost =
                await this.llmRequestsService.getTotalAttemptCost(
                    request.id,
                );

            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.SUCCESS,
                inputTokens,
                outputTokens,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: totalRequestCost,
            });

            try {
                const cacheKey = this.generateCacheKey(
                    prompt,
                    primaryExecution.model,
                    apiKeyId,
                );

                await this.redisService.set(
                    cacheKey,
                    JSON.stringify({
                        provider: primaryProvider.name,
                        providerId: primaryProvider.id,
                        result: primaryExecution.result,
                    }),
                    3600,
                );
            } catch {
            }

            return {
                requestId: request.id,
                provider: primaryProvider.name,
                ...primaryExecution.result,
            };
        }

        const primaryFailureUsage =
            this.getErrorUsage(primaryError);

        const primaryFailureCost = primaryFailureUsage
            ? this.pricingService.calculateCost(
                  primaryModel,
                  primaryFailureUsage.inputTokens,
                  primaryFailureUsage.outputTokens,
              )
            : undefined;

        await this.llmRequestsService.updateAttempt(
            primaryAttempt.id,
            {
                status: 'FAILED',
                inputTokens: primaryFailureUsage?.inputTokens,
                outputTokens: primaryFailureUsage?.outputTokens,
                latencyMs: Date.now() - primaryStartTime,
                estimatedCost: primaryFailureCost,
                errorCode:
                    primaryError instanceof Error
                        ? primaryError.name
                        : 'UNKNOWN_ERROR',
            },
        );

        const primaryRequestCost =
            await this.llmRequestsService.getTotalAttemptCost(
                request.id,
            );

        let fallbackProvider;

        try {
            fallbackProvider =
                await this.providerSelector.selectFallbackProvider(
                    primaryProvider.id,
                );
        } catch {
            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: primaryRequestCost,
                errorCode: 'FALLBACK_SELECTION_FAILED',
            });

            throw new ServiceUnavailableException(
                'Unable to select a fallback provider',
            );
        }

        if (!fallbackProvider) {
            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: primaryRequestCost,
                errorCode: 'ALL_PROVIDERS_FAILED',
            });

            throw new ServiceUnavailableException(
                'All available LLM providers failed',
            );
        }

        const fallbackModel = this.providerModels[fallbackProvider.name];

        if (!fallbackModel) {
            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.FAILED,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: primaryRequestCost,
                errorCode: 'FALLBACK_MODEL_NOT_CONFIGURED',
            });

            throw new ServiceUnavailableException(
                `No model configured for provider: ${fallbackProvider.name}`,
            );
        }

        const fallbackAttempt =
            await this.llmRequestsService.createAttempt(
                request.id,
                fallbackProvider.id,
                fallbackModel,
            );

        const fallbackStartTime = Date.now();

        let fallbackExecution: ProviderExecution | undefined;
        let fallbackError: unknown;

        try {
            fallbackExecution = await this.executeProvider(
                fallbackProvider.name,
                prompt,
            );
        } catch (error) {
            fallbackError = error;
        }

        if (fallbackExecution) {
            const fallbackLatencyMs =
                Date.now() - fallbackStartTime;

            const inputTokens =
                fallbackExecution.result.usage?.prompt_tokens ?? 0;

            const outputTokens =
                fallbackExecution.result.usage?.completion_tokens ?? 0;

            const estimatedCost = this.pricingService.calculateCost(
                fallbackExecution.model,
                inputTokens,
                outputTokens,
            );

            await this.llmRequestsService.updateAttempt(
                fallbackAttempt.id,
                {
                    status: 'SUCCESS',
                    inputTokens,
                    outputTokens,
                    latencyMs: fallbackLatencyMs,
                    estimatedCost,
                },
            );

            const totalRequestCost =
                await this.llmRequestsService.getTotalAttemptCost(
                    request.id,
                );

            await this.llmRequestsService.updateRequest(request.id, {
                status: FinalRequestStatus.SUCCESS,
                inputTokens,
                outputTokens,
                latencyMs: Date.now() - requestStartTime,
                estimatedCost: totalRequestCost,
            });

            try {
                const cacheKey = this.generateCacheKey(
                    prompt,
                    fallbackExecution.model,
                    apiKeyId,
                );

                await this.redisService.set(
                    cacheKey,
                    JSON.stringify({
                        provider: fallbackProvider.name,
                        providerId: fallbackProvider.id,
                        result: fallbackExecution.result,
                    }),
                    3600,
                );
            } catch {
            }

            return {
                requestId: request.id,
                provider: fallbackProvider.name,
                ...fallbackExecution.result,
            };
        }

        const fallbackFailureUsage =
            this.getErrorUsage(fallbackError);

        const fallbackFailureCost = fallbackFailureUsage
            ? this.pricingService.calculateCost(
                  fallbackModel,
                  fallbackFailureUsage.inputTokens,
                  fallbackFailureUsage.outputTokens,
              )
            : undefined;

        await this.llmRequestsService.updateAttempt(
            fallbackAttempt.id,
            {
                status: 'FAILED',
                inputTokens: fallbackFailureUsage?.inputTokens,
                outputTokens: fallbackFailureUsage?.outputTokens,
                latencyMs: Date.now() - fallbackStartTime,
                estimatedCost: fallbackFailureCost,
                errorCode:
                    fallbackError instanceof Error
                        ? fallbackError.name
                        : 'UNKNOWN_ERROR',
            },
        );

        const finalRequestCost =
            await this.llmRequestsService.getTotalAttemptCost(
                request.id,
            );

        await this.llmRequestsService.updateRequest(request.id, {
            status: FinalRequestStatus.FAILED,
            latencyMs: Date.now() - requestStartTime,
            estimatedCost: finalRequestCost,
            errorCode: 'ALL_PROVIDERS_FAILED',
        });

        throw new ServiceUnavailableException(
            'All available LLM providers failed',
        );
    }

    private async executeProvider(
        providerName: string,
        prompt: string,
    ): Promise<ProviderExecution> {
        const model = this.providerModels[providerName];

        if (!model) {
            throw new ServiceUnavailableException(
                `No model configured for provider: ${providerName}`,
            );
        }

        const adapter =
            this.providerRegistry.getAdapter(providerName);

        const result = await adapter.generateResponse(prompt, model);

        return {
            model,
            result: {
                ...result,
                usage: result.usage ?? undefined,
            },
        };
    }

    private generateCacheKey(
        prompt: string,
        model: string,
        apiKeyId: string,
    ): string {
        const hash = createHash('sha256')
            .update(
                JSON.stringify({
                    apiKeyId,
                    prompt,
                    model,
                }),
            )
            .digest('hex');

        return `llm-cache:v3:${hash}`;
    }

    private getErrorUsage(error: unknown) {
        if (!error || typeof error !== 'object') {
            return null;
        }

        const usage = (error as ProviderErrorWithUsage).usage;

        if (!usage) {
            return null;
        }

        const inputTokens = usage.prompt_tokens;
        const outputTokens = usage.completion_tokens;

        if (
            !Number.isInteger(inputTokens) ||
            !Number.isInteger(outputTokens) ||
            inputTokens! < 0 ||
            outputTokens! < 0
        ) {
            return null;
        }

        return {
            inputTokens: inputTokens!,
            outputTokens: outputTokens!,
        };
    }

    testFailureCost(error: unknown, model: string) {
    const usage = this.getErrorUsage(error);

    if (!usage) {
        return null;
    }

    return this.pricingService.calculateCost(
        model,
        usage.inputTokens,
        usage.outputTokens,
    );
}
}
