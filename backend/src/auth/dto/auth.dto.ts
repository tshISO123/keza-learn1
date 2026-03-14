
import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength, IsEnum, IsOptional, IsBoolean } from 'class-validator';

export enum Role {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
  HEADMASTER = 'HEADMASTER',
  PARENT = 'PARENT'
}

export class AuthDto {
  @IsEmail({}, { message: 'A valid school or personal email is required' })
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  @MaxLength(32, { message: 'Password too long' })
  password: string;
}

export class RegisterDto extends AuthDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  name: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  grade?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  subject?: string;

  @IsOptional()
  @IsString()
  schoolCode?: string; // New field for joining an Organization

  @IsOptional()
  @IsBoolean()
  isSchoolLinked?: boolean;

  @IsOptional()
  @IsString()
  inviteCode?: string;
}
