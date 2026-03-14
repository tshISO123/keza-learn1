import { IsNotEmpty, IsString, IsNumber, IsBoolean, IsOptional, Min, Max } from 'class-validator';

export class SessionStartDto {
  @IsOptional()
  @IsString()
  topicId?: string;
}

export class SessionEndDto {
  @IsNotEmpty()
  @IsString()
  sessionId: string;
}

export class TutorFeedbackDto {
  @IsNotEmpty()
  @IsString()
  tutorMessageId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @IsOptional()
  @IsBoolean()
  helpful?: boolean;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class DailyAssessmentDto {
  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsString()
  grade?: string;

  @IsOptional()
  @IsString()
  studentId?: string;
}