import { Body, Controller, Post, UseGuards, Req } from '@nestjs/common';
import { LlmGatewayService } from './llm-gateway.service';
import { generateResponseDto } from '../llm-requests/dto/generate-response.dto';
import { ApiKeyGuard } from 'src/api-keys/api-key/api-key.guard';
import type { AuthenticatedRequest } from 'src/api-keys/api-key/api-key.guard';
import { RateLimitGuard } from './rate-limit/rate-limit.guard';

@Controller('llm')
export class LlmGatewayController {
  constructor(
    private readonly llmGatewayService: LlmGatewayService,
  ) {}

  @Post('chat')
  @UseGuards(ApiKeyGuard, RateLimitGuard)
  generate(
    @Body() body: generateResponseDto, 
    @Req() request: AuthenticatedRequest
  ) {
    return this.llmGatewayService.generate(
      body.prompt,
      request.apiKey!.id,
    );
  }

  
}