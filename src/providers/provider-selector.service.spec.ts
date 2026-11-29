import { Test, TestingModule } from '@nestjs/testing';
import { ProviderSelectorService } from './provider-selector.service';

describe('ProviderSelectorService', () => {
  let service: ProviderSelectorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProviderSelectorService],
    }).compile();

    service = module.get<ProviderSelectorService>(ProviderSelectorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
