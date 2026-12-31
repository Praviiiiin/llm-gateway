import { IsEnum, IsInt, IsOptional, IsString, Min, IsBoolean, IsNumber, isNumber } from 'class-validator';

export enum FinalRequestStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  TIMEOUT = 'TIMEOUT',
}

export class UpdateLlmRequestDto {
  @IsEnum(FinalRequestStatus)
  status!: FinalRequestStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  inputTokens?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  outputTokens?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  latencyMs?: number;

  @IsOptional()
  @IsString()
  errorCode?: string;

  @IsOptional()
  @IsString()
  providerId?: string;

  @IsOptional()
  @IsBoolean()
  cacheHit?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(0)
  estimatedCost?: number | null;

  @IsNumber()
  @IsOptional()
  @Min(0)
  clientCost?: number | null;
}