import { Controller, Body, Post } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { generateResponseDto } from 'src/llm-requests/dto/generate-response.dto';
import { ProviderHealthService } from './provider-health.service';
import { ModelName } from 'src/generated/prisma/internal/prismaNamespace';

@Controller('providers/gemini')
export class GeminiController {
    constructor(
        private readonly geminiService: GeminiService,
        private readonly providerHealthService: ProviderHealthService,
    ) {}

    @Post('generate')
    generate(@Body() body: generateResponseDto) {
        return this.geminiService.generateResponse(
            body.prompt, 
            'gemini-3.5-flash-lite'
        );
    }

    @Post('health-check')
    checkHealth() {
        return this.providerHealthService.checkGeminiHealth();
    }

}
