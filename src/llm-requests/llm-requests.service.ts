import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateLlmRequestDto } from './dto/update-llm-request.dto';

@Injectable()
export class LlmRequestsService {
    constructor(private readonly prisma: PrismaService) {}

    async createPendingRequest(model: string, providerId?: string) {
        return this.prisma.llmRequest.create({
            data: {
                model: model,
                providerId,
                status: 'PENDING',
            },
        });
    }

    async updateRequest(id: string, data: UpdateLlmRequestDto) {
        return this.prisma.llmRequest.update({
            where: {
                id: id,
            },
            data: data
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
