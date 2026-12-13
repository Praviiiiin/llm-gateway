import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { ApiKeysService } from '../api-keys.service';

export interface  AuthenticatedRequest extends Request {
  apiKey?: {
    id: string,
    identifier: string,
  };
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeysService: ApiKeysService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const apiKey = request.headers['x-api-key'];

    if(typeof apiKey !== 'string') {
      throw new UnauthorizedException('Api Key is required')
    }

    request.apiKey = await this.apiKeysService.validateApiKey(apiKey);

    return true;
  }
}
