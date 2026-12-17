import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';

function trimStringArray(value: unknown): unknown {
  if (!Array.isArray(value)) {
    return value;
  }
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : item))
    .filter((item) => item !== '');
}

export class ProjectDataDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 200)
  title!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(30, 5000)
  description!: string;

  @Transform(({ value }) => trimStringArray(value))
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Length(1, 50, { each: true })
  keywords!: string[];

  @IsOptional()
  @IsUUID()
  facultyId?: string;

  @IsOptional()
  @IsUUID()
  careerId?: string;
}

export class CreateProjectDto extends ProjectDataDto {}

export class UpdateProjectDto extends ProjectDataDto {}
