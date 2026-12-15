import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { group } from 'console';

@Injectable()
export class ApiKeysService {
    constructor(private readonly prisma: PrismaService) {}

    async createApiKey() {
        const identifier = randomBytes(8).toString('hex');
        const secret = randomBytes(32).toString('hex');
        
        const keyHash = createHash('sha256').update(secret).digest('hex');

        const apiKey = await this.prisma.apiKey.create({
            data: {
                identifier,
                keyHash,
            },
        });

        return {
            id: apiKey.id,
            apiKey: `lgw_${identifier}.${secret}`,
        };
    }

    async validateApiKey(rawKey: string) {
        const parts = rawKey.split('.')
        
        if(parts.length !==2 || !parts[0].startsWith('lgw_')) {
            throw new UnauthorizedException('Invalid Api Key');
        }

        const identifier = parts[0].slice(4);
        const secret = parts[1];

        const apiKey = await this.prisma.apiKey.findUnique({
            where: { identifier },
        });

        if(!apiKey) {
            throw new UnauthorizedException('Invalid Api Key');
        }

        if(apiKey.status !== 'ACTIVE') {
            throw new UnauthorizedException('Api key is not active');
        }

        if(apiKey.expiresAt && apiKey.expiresAt <= new Date()) {
            throw new UnauthorizedException('API key has expired');
        }

        if(!apiKey.keyHash) {
            throw new UnauthorizedException('Invalid Api Key');
        }

        const suppliedHash = createHash('sha256').update(secret).digest('hex');
        const storedBuffer = Buffer.from(apiKey.keyHash, 'hex');
        const suppliedBuffer = Buffer.from(suppliedHash, 'hex');

        if( storedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(storedBuffer, suppliedBuffer)
        ) {
            throw new UnauthorizedException('Invalid Api Key');
        }

        return { id: apiKey.id,
            identifier: apiKey.identifier,
        };
    }

    async revokeApiKey (apiKeyId: string) {
        const apiKey = await this.prisma.apiKey.findUnique({
            where: { id: apiKeyId },
        });

        if(!apiKey) {
            throw new UnauthorizedException('API key not found');
        }

        if(apiKey.status !== 'ACTIVE') {
            throw new UnauthorizedException('API key is not active');
        }

        return this.prisma.apiKey.update({
            where: { id: apiKeyId },
            data: {
                status: 'REVOKED',
                revokedAt: new Date(),
            },
        });
    }

    async getUsageStats(apiKeyId: string) {
        const stats = await this.prisma.llmRequest.aggregate({
            where: {
                apiKeyId,
            },
            _count:{
                _all: true,
            },
            _sum: {
                inputTokens: true,
                outputTokens: true,
                estimatedCost: true,
            },
            _avg: {
                latencyMs: true,
            },
        });

        const successfulRequests = await this.prisma.llmRequest.count({
            where: {
                apiKeyId,
                status: 'SUCCESS',
            },
        });

        const failedRequests = await this.prisma.llmRequest.count({
            where: {
                apiKeyId,
                status: 'FAILED',
            },
        });

        const cacheHits = await this.prisma.llmRequest.count({
            where: {
                apiKeyId,
                cacheHit: true,
            },
        });

        return {
            totalRequests: stats._count._all,
            successfulRequests,
            failedRequests,
            cacheHits,
            cacheHitRate:
                stats._count._all > 0
                    ? Number(
                        ((cacheHits / stats._count._all) * 100).toFixed(2),
                    )
                  :  0,
            totalInputTokens: stats._sum.inputTokens ?? 0,
            totalOutputTokens: stats._sum.outputTokens ?? 0,
            averageLatencyMs: stats._avg.latencyMs ?? 0,
            estimatedCost: stats._sum.estimatedCost?.toString() ?? '0',
        };
    }
    
    async getProviderUsageStats(apiKeyId: string) {
        const attempts = await this.prisma.llmProviderAttempt.groupBy({
            by: ['providerId'],
            where: {
                request: {
                    apiKeyId,
                },
            },
            _count: {
                _all: true,
            },
            _sum: {
                inputTokens: true,
                outputTokens: true
            },
            _avg: {
                latencyMs: true
            },
        });

        const statusGroups = await this.prisma.llmProviderAttempt.groupBy({
            by: ['providerId', 'status'],
            where: {
                request: {
                    apiKeyId,
                },
            },
            _count: {
                _all: true,
            },
        });

        const results = await Promise.all(
            attempts.map(async(attempt) => {
                const provider = await this.prisma.llmProvider.findUnique({
                    where: {
                        id: attempt.providerId,
                    },
                    select: {
                        name: true,
                    },
                });

                const providerStatuses = statusGroups.filter(
                    (group) => group.providerId === attempt.providerId,
                );

                const successfulAttempts = providerStatuses.find((group) => group.status === 'SUCCESS')?._count._all;
                const failedAttempts = providerStatuses.find((group) => group.status === 'FAILED')?._count._all;
                const timedOutAttempts = providerStatuses.find((group) => group.status === 'TIMEOUT')?._count._all;

                return {
                    provider: provider?.name ??'Unknwown',
                    totalAttempts: attempt._count._all,
                    inputTokens: attempt._sum.inputTokens ?? 0,
                    outputTokens: attempt._sum.outputTokens ?? 0,
                    averageLatencyMs: attempt._avg.latencyMs ?? 0,
                    successfulAttempts,
                    failedAttempts,
                    timedOutAttempts,
                };
            }),
        );
    }
}
