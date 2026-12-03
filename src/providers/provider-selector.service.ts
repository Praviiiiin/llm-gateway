import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProviderSelectorService {
    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async selectProvider() {
        const provider = await this.prisma.llmProvider.findFirst({
            where: {
                status: 'ACTIVE',
                healthStatus: 'HEALTHY',
            },
        });

        if(!provider) {
            throw new ServiceUnavailableException(
                'No healthy LLM provider is currently available'
            );
        }

        return provider;
    }

    async selectedProvider() {
        const providers = await this.prisma.llmProvider.findMany({
            where: {
                status: 'ACTIVE',
                healthStatus: 'HEALTHY',
            }, 
        });

        const providerPriority: Record<string, number> = {
            groq: 1,
            gemini: 2,
        };

        const sortedProviders = providers.sort(
            (a, b) => 
            (providerPriority[a.name] ?? 999) - (providerPriority[b.name] ?? 999)
        );

        const selectedProvider= sortedProviders[0]

        if(!selectedProvider) {
            throw new ServiceUnavailableException(
                'No healthy LLM provider is currently available',
            );
        }

        return selectedProvider
    } 

    async selectFallbackProvider(excludedProviderId: string) {
        const provider = await this.prisma.llmProvider.findFirst({
            where: {
                status: 'ACTIVE',
                healthStatus: 'HEALTHY',
                id: {
                    not: excludedProviderId,
                },
            },
        });
        return provider;
    }
}
