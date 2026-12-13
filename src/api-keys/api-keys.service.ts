import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { createHash, randomBytes, timingSafeEqual } from 'crypto';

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
}
