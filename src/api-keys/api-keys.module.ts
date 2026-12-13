import { Module } from '@nestjs/common';
import { ApiKeysService } from './api-keys.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ApiKeysController } from './api-keys.controller';
import { ApiKeyGuard } from './api-key/api-key.guard';

@Module({
  providers: [ApiKeysService, ApiKeyGuard],
  imports: [PrismaModule],
  exports: [ApiKeysService, ApiKeyGuard],
  controllers: [ApiKeysController],
})
export class ApiKeysModule {}
