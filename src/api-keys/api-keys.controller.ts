import { Body, Controller, Headers, Post, Get, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiKeysService } from './api-keys.service';
import { ApiKeyGuard } from './api-key/api-key.guard';
import type { AuthenticatedRequest } from './api-key/api-key.guard';

@Controller('api-keys')
export class ApiKeysController {
    constructor(
        private readonly apiKeysService: ApiKeysService,
    ) {}

    @Post()
    createApiKey() {
        return this.apiKeysService.createApiKey();
    }

    @Post('validate')
    async validateApiKey(
        @Headers('x-api-key') apiKey: string,
    ) {
        if(!apiKey) {
            throw new UnauthorizedException('Api Key is required');
        }

        return this.apiKeysService.validateApiKey(apiKey)
    }

    @Post('revoke')
    @UseGuards(ApiKeyGuard)
    revokeApiKe(@Req() request: AuthenticatedRequest) {
        return this.apiKeysService.revokeApiKey(
            request.apiKey!.id
        )
    }

    @Get('usage')
    @UseGuards(ApiKeyGuard)
    getUsage(@Req() request: AuthenticatedRequest) {
        return this.apiKeysService.getUsageStats(
            request.apiKey!.id,
        )
    }

    @Get('usage/providers')
    @UseGuards(ApiKeyGuard)
    getProviderUsage(@Req() request: AuthenticatedRequest) {
        return this.apiKeysService.getProviderUsageStats(
            request.apiKey!.id,
        );
    }
}
