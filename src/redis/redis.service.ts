import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy, OnModuleInit {
    private readonly redis: Redis;

    constructor() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: Number(process.env.REDIS_PORT || 6379),
            maxRetriesPerRequest: 3,
        });
    }

    async onModuleInit() {
        await this.redis.ping();
        console.log('Redis is connected successfully');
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
} 
