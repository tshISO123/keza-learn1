import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class StartSessionDto {
  @IsString()
  @IsNotEmpty()
  topic: string;
}

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @IsString()
  @IsNotEmpty()
  content: string; // The user's question or answer
}

// Internal Types for AI Processing
export interface TutorBlock {
  type: 'explanation' | 'step' | 'math' | 'visual' | 'question' | 'hint' | 'buttons';
  content: any;
}

export interface TutorResponse {
  blocks: TutorBlock[];
  competencyUpdate?: {
    scoreChange: number;
    misconception?: string;
  };
}