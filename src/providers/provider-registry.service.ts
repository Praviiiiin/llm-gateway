import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { GroqService } from './groq.service';
import { LlmProviderAdapter } from './interfaces/llm-provider.interface';

@Injectable()
export class ProviderRegistryService {
  private readonly adapters: Map<string, LlmProviderAdapter>;

  constructor(
    private readonly groqService: GroqService
  ) {
    this.adapters = new Map([
        ['groq', this.groqService],
    ]);
  }

  getAdapter(providerName: string): LlmProviderAdapter {
    const adapter = this.adapters.get(providerName);

    if(!adapter) {
        throw new ServiceUnavailableException(
            `No adapter is registered for provider ${providerName}`,
        );
    }
    return adapter;
  }
}