import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { LlmRequestsModule } from './llm-requests/llm-requests.module';
import { ProvidersModule } from './providers/providers.module';
import { ScheduleModule } from '@nestjs/schedule';
import { LlmGatewayModule } from './llm-gateway/llm-gateway.module';
import { RedisModule } from './redis/redis.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { PricingService } from './pricing/pricing.service';

@Module({
  
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule, LlmRequestsModule, ProvidersModule, LlmGatewayModule, RedisModule, ApiKeysModule
  ],
  controllers: [AppController],
  providers: [AppService, PricingService],
})
export class AppModule {}
