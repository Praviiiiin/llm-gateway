import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LlmRequestsService {
    constructor(private readonly prisma: PrismaService) {}

    async createPendingRequest(
        model: string,
        providerId?: string,
        apiKeyId?: string,
        ) {
        return this.prisma.llmRequest.create({
            data: {
            model,
            providerId,
            apiKeyId,
            status: 'PENDING',
            },
        });
        }

    async updateRequest(
        id: string,
        data: {
            status: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
            inputTokens?: number;
            outputTokens?: number;
            latencyMs?: number;
            errorCode?: string;
            cachedFromProviderId?: string;
            cacheHit?: boolean;
        },
    ) {
        return this.prisma.llmRequest.update({
            where: { id },
            data,
        });
    }

    async getRequestById(id: string) {
        return this.prisma.llmRequest.findUnique({
            where: {
                id: id,
            },
        });
    }

    async createAttempt(
        requestId: string,
        providerId: string,
        model: string,
    ) {
        return this.prisma.llmProviderAttempt.create({
            data: {
                requestId,
                providerId,
                model,
                status: 'PENDING'
            }
        })
    }

    async updateAttempt(
        id: string,
        data: {
            status: 'SUCCESS' | 'FAILED' | 'PENDING';
            inputTokens?: number,
            outputTokens?: number,
            latencyMs?: number,
            errorCode?: string,
        },
    ) {
        return this.prisma.llmProviderAttempt.update({
            where: {
                id,
            },
            data
        });
    }
}
