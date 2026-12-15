import { IsEnum, IsInt, IsOptional, IsString, Min, IsBoolean } from 'class-validator';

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
}