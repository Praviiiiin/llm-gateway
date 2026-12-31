import { Test, TestingModule } from '@nestjs/testing';
import { LlmRequestsService } from './llm-requests.service';

describe('LlmRequestsService', () => {
  let service: LlmRequestsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LlmRequestsService],
    }).compile();

    service = module.get<LlmRequestsService>(LlmRequestsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
