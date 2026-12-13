import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy, OnModuleInit {
    private readonly redis: Redis;
    private readonly logger = new Logger(RedisService.name);

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: Number(process.env.REDIS_PORT || 6379),
            maxRetriesPerRequest: 3,
        });

        this.redis.on('error', (error) => {
            this.logger.warn(`Redis connection error: ${error.message}`);
        });
    }

    async onModuleInit() {
        try {
            await this.redis.ping();
            console.log('Redis is connected successfully');
        } catch (error) {
            this.logger.warn('Redis is unavailable. Continuing without cache.')
        }
    }

    async onModuleDestroy() {
        await this.redis.quit();        
    }

    async set(key: string, value: string, ttlSeconds: number) {
        await this.redis.set(key, value, 'EX', ttlSeconds);
    }

    async get(key: string): Promise<string | null> {
        return this.redis.get(key);
    }

    async delete(key: string) {
        await this.redis.del(key);
    }

    async incrementWithExpiry(
        key: string,
        ttlSeconds: number
    ): Promise<number> {
        const script = `
        local current = redis.call('INCR', KEYS[1])
        
        if current == 1 then
            redis.call('EXPIRE', KEYS[1], ARGV[1])
        end
    `;

    const result = await this.redis.eval(
        script,
        1,
        key,
        ttlSeconds,
    );

    return Number(result);
    }
} 
