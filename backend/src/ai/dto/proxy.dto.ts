import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProxyConfigDto {
  @IsOptional()
  @IsString()
  @MaxLength(20000)
  systemInstruction?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8192)
  maxOutputTokens?: number;

  @IsOptional()
  @IsIn(['application/json', 'text/plain'])
  responseMimeType?: string;

  @IsOptional()
  @IsObject()
  responseSchema?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  tools?: Record<string, unknown>[];
}

/** Body for POST /api/ai/generate and /api/ai/stream. The model is chosen by the server. */
export class ProxyGenerateDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(60)
  @IsObject({ each: true })
  contents: Record<string, unknown>[];

  @IsOptional()
  @ValidateNested()
  @Type(() => ProxyConfigDto)
  config?: ProxyConfigDto;
}
