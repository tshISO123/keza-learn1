
import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength, IsIn, IsOptional, IsBoolean } from 'class-validator';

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
  @MaxLength(128, { message: 'Password too long' })
  password: string;
}

/** Roles a person may request when signing up. ADMIN is never self-assignable. */
export const SELF_REGISTER_ROLES = [Role.STUDENT, Role.PARENT, Role.TEACHER, Role.HEADMASTER] as const;

export class RegisterDto extends AuthDto {
  @IsString()
  @MinLength(10, { message: 'Password must be at least 10 characters long' })
  @MaxLength(128, { message: 'Password too long' })
  declare password: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  name: string;

  @IsOptional()
  @IsIn(SELF_REGISTER_ROLES, { message: 'Role must be STUDENT, PARENT, TEACHER or HEADMASTER' })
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
