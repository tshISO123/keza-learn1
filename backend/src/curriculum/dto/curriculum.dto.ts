
import { IsNotEmpty, IsString, IsOptional, IsInt, IsEnum, IsUrl, IsArray, ValidateNested, Min, Max, IsBoolean, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

// ... (Enums remain same)
export enum ResourceType { VIDEO = 'VIDEO', PDF = 'PDF', QUIZ = 'QUIZ', LINK = 'LINK', SIMULATION = 'SIMULATION' }
export enum CurriculumStandard { CAPS = 'CAPS', IEB = 'IEB', CAMBRIDGE = 'CAMBRIDGE', CUSTOM = 'CUSTOM' }
export enum EducationalPhase { FOUNDATION = 'Foundation', INTERMEDIATE = 'Intermediate', SENIOR = 'Senior', FET = 'FET' }
export enum CurriculumDifficulty { FOUNDATION = 'Foundation', CORE = 'Core', MASTERY = 'Mastery', ENRICHMENT = 'Enrichment' }
export enum BloomLevel { REMEMBER = 'Remember', UNDERSTAND = 'Understand', APPLY = 'Apply', ANALYZE = 'Analyze', EVALUATE = 'Evaluate', CREATE = 'Create' }
export enum AssessmentType { DIAGNOSTIC = 'diagnostic', FORMATIVE = 'formative', SUMMATIVE = 'summative', PRACTICAL = 'practical', EXAM = 'exam' }

// ... (Sub-DTOs remain same)

export class CreateSubjectDto {
  @IsString()
  @IsNotEmpty()
  @IsUUID()
  idempotencyKey: string; // Required for safe retries

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(EducationalPhase)
  @IsNotEmpty()
  phase: EducationalPhase;

  @IsString()
  @IsNotEmpty()
  gradeRange: string;

  @IsEnum(CurriculumStandard)
  @IsNotEmpty()
  curriculumStandard: CurriculumStandard;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStrandDto)
  strands?: CreateStrandDto[];

  @IsOptional()
  @IsString()
  description?: string;
}

// ... (Rest of file preserved)
export class UpdateSubjectDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsEnum(EducationalPhase) phase?: EducationalPhase;
  @IsOptional() @IsString() gradeRange?: string;
  @IsOptional() @IsEnum(CurriculumStandard) curriculumStandard?: CurriculumStandard;
  @IsOptional() @IsString() description?: string;
}
export class CreateTopicDto { @IsString() @IsNotEmpty() title: string; @IsString() @IsNotEmpty() subjectId: string; @IsOptional() @IsString() description?: string; }
export class CreateSubTopicDto { @IsString() @IsNotEmpty() title: string; @IsString() @IsNotEmpty() topicId: string; }
export class CreateObjectiveDto { @IsString() @IsNotEmpty() description: string; @IsString() @IsNotEmpty() subTopicId: string; }
export class CreateStandardDto { @IsString() @IsNotEmpty() description: string; @IsString() @IsNotEmpty() subTopicId: string; }
export class CreateResourceDto { @IsString() @IsNotEmpty() title: string; @IsEnum(ResourceType) type: ResourceType; @IsUrl() url: string; @IsString() @IsNotEmpty() subTopicId: string; }
export class CreateStrandDto { @IsString() @IsNotEmpty() name: string; }
