import { Module } from '@nestjs/common';
import { LlmGatewayService } from './llm-gateway.service';
import { LlmGatewayController } from './llm-gateway.controller';
import { ProvidersModule } from 'src/providers/providers.module';
import { LlmRequestsModule } from 'src/llm-requests/llm-requests.module';
import { RedisModule } from 'src/redis/redis.module';
import { ApiKeysModule } from 'src/api-keys/api-keys.module';
import { RateLimitGuard } from './rate-limit/rate-limit.guard';
import { PricingModule } from 'src/pricing/pricing.module';

@Module({
  imports: [ProvidersModule, LlmRequestsModule, RedisModule, ApiKeysModule, PricingModule],
  providers: [LlmGatewayService, RateLimitGuard],
  controllers: [LlmGatewayController]
})
export class LlmGatewayModule {}
