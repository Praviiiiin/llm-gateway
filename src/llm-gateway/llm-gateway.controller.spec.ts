import { Test, TestingModule } from '@nestjs/testing';
import { LlmGatewayController } from './llm-gateway.controller';

describe('LlmGatewayController', () => {
  let controller: LlmGatewayController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LlmGatewayController],
    }).compile();

    controller = module.get<LlmGatewayController>(LlmGatewayController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
