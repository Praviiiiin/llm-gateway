import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ServiceUnavailableException, HttpException, HttpStatus } from '@nestjs/common';
import { RedisService } from 'src/redis/redis.service';
import { AuthenticatedRequest } from 'src/api-keys/api-key/api-key.guard';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly limit = 10;
  private readonly ttlSeconds = 60;

  constructor(
    private readonly redisService: RedisService,
  ) {}
  
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    
    const apiKeyId = request.apiKey?.id;

    if(!apiKeyId) {
      throw new UnauthorizedException('API key is required');
    }

    const redisKey = `rate-limit:${apiKeyId}`;

    let requestCount: number;
    
    try {
      requestCount = await this.redisService.incrementWithExpiry(
        redisKey,
        this.ttlSeconds,
      );
    } catch {
      throw new ServiceUnavailableException(
        'Rate limit service is unavailable',
      );
    }

    if(requestCount > this.limit) {
      throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }

    return true
  }
}
