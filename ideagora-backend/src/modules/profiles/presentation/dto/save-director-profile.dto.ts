import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  ValidateNested,
} from 'class-validator';

function trimStringArray(value: unknown): unknown {
  return Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : item))
    : value;
}

export class SaveDirectorProfileDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(10, 3000)
  summary!: string;

  @Transform(({ value }) => trimStringArray(value))
  @IsArray()
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  specializations!: string[];

  @Transform(({ value }) => trimStringArray(value))
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AcademicDegreeDto)
  academicDegrees!: AcademicDegreeDto[];

  @Transform(({ value }) => trimStringArray(value))
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkExperienceDto)
  workExperience!: WorkExperienceDto[];

  @Transform(({ value }) => trimStringArray(value))
  @IsArray()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { each: true },
  )
  @Length(1, 2048, { each: true })
  externalLinks!: string[];
}

export class AcademicDegreeDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  title!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  institution!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @Length(0, 20)
  year!: string;
}

export class WorkExperienceDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  position!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 200)
  institution!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @Length(0, 100)
  period!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description!: string;
}
