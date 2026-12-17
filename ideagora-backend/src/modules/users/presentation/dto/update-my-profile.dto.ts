import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';

function parseInterestIds(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.trim() === '') return [];
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  }
  return value;
}

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class UpdateMyProfileDto {
  @Transform(({ value }) => trimString(value))
  @IsOptional()
  @IsString()
  @Length(1, 100)
  firstName?: string;

  @Transform(({ value }) => trimString(value))
  @IsOptional()
  @IsString()
  @Length(1, 100)
  lastName?: string;

  @Transform(({ value }) => trimString(value))
  @IsOptional()
  @IsString()
  @Length(0, 20)
  @Matches(/^[+\d\s()-]*$/, {
    message: 'El teléfono solo puede incluir números, espacios y signos.',
  })
  phone?: string;

  @Transform(({ value }) => trimString(value))
  @IsOptional()
  @IsString()
  @Length(0, 120)
  jobTitle?: string;

  @Transform(({ value }) => parseInterestIds(value))
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  interestIds?: string[];
}
