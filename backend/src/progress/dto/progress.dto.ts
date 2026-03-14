
import { IsNotEmpty, IsString, IsNumber, IsOptional, IsArray, Min, Max, IsUUID } from 'class-validator';

export class LogActivityDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  idempotencyKey: string; // Client-generated UUID for the transaction

  @IsString()
  @IsNotEmpty()
  lessonId: string;

  @IsString()
  @IsNotEmpty()
  topicId: string;

  @IsOptional()
  @IsString()
  loId?: string;

  @IsNumber()
  @Min(0)
  @Max(1)
  score: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  misconceptions?: string[];
}

export class MasteryUpdateDto {
  @IsString()
  topicId: string;

  @IsNumber()
  currentMastery: number;

  @IsString()
  recommendedDifficulty: string;
}
