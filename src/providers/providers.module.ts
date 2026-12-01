import { Module } from '@nestjs/common';
import { GroqService } from './groq.service';
import { GroqController } from './groq.controller';
import { LlmRequestsModule } from 'src/llm-requests/llm-requests.module';
import { ProviderHealthService } from './provider-health.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ProviderSelectorService } from './provider-selector.service';
import { ProviderRegistryService } from './provider-registry.service';
import { GeminiService } from './gemini.service';
import { GeminiController } from './gemini.controller';

@Module({
  imports: [LlmRequestsModule, PrismaModule],
  providers: [GroqService, ProviderHealthService, ProviderSelectorService, ProviderRegistryService, GeminiService],
  exports: [GroqService, ProviderHealthService, ProviderSelectorService, ProviderRegistryService],
  controllers: [GroqController, GeminiController],
})
export class ProvidersModule {}
