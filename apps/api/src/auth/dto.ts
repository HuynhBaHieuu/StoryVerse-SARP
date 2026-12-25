import type { LoginInput, RefreshInput, RegisterInput } from '@storyverse/shared';
import { Transform } from 'class-transformer';
import { IsByteLength, IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trimLower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

// DTOs implement the shared input types so a contract change breaks both web and api builds.
export class RegisterDto implements RegisterInput {
  @Transform(trimLower)
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  // bcrypt reads only the first 72 bytes (UTF-8): more would be ignored silently.
  @IsByteLength(0, 72, { message: 'password must be at most 72 bytes' })
  @Matches(/[A-Za-z]/, { message: 'password must contain a letter' })
  @Matches(/\d/, { message: 'password must contain a digit' })
  password: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  displayName: string;
}

export class LoginDto implements LoginInput {
  @Transform(trimLower)
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}

export class RefreshDto implements RefreshInput {
  @IsString()
  @MinLength(1)
  refreshToken: string;
}
