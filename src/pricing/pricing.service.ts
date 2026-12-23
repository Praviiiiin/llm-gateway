import { Injectable } from '@nestjs/common';

interface ModelPricing {
    inputPricePerMillion: number,
    outputPricePerMillion: number,
}

@Injectable()
export class PricingService {
    private readonly pricing: Record<string, ModelPricing> = {
        'openai/gpt-oss-120b' : {
            inputPricePerMillion: 0.10,
            outputPricePerMillion: 0.40,
        },

        'gemini-3.5-flash-lite': {
            inputPricePerMillion: 0.10,
            outputPricePerMillion: 0.10
        },
    };

    calculateCost(
        model: string,
        inputTokens: number,
        outputTokens: number,
    ): number {
        const modelPricing = this.pricing[model];
        
        if(!modelPricing) {
            throw new Error(`Pricing is not configured for model : ${model}`);
        }

        const inputCost = (inputTokens * modelPricing.inputPricePerMillion) / 1_100_000;

        const outputCost = (outputTokens * modelPricing.outputPricePerMillion) / 1_000_000;

        return Number((inputCost + outputCost).toFixed(10));
    }
}
