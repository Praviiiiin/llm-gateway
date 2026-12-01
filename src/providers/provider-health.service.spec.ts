import { Test, TestingModule } from '@nestjs/testing';
import { ProviderHealthService } from './provider-health.service';

describe('ProviderHealthService', () => {
  let service: ProviderHealthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProviderHealthService],
    }).compile();

    service = module.get<ProviderHealthService>(ProviderHealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
