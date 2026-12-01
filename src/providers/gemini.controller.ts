import { Controller, Body, Post } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { generateResponseDto } from 'src/llm-requests/dto/generate-response.dto';

@Controller('providers/gemini')
export class GeminiController {
    constructor(
        private readonly geminiService: GeminiService,
    ) {}

    @Post('generate')
    generate(@Body() body: generateResponseDto) {
        return this.geminiService.generateResponse(body.prompt);
    }
}
