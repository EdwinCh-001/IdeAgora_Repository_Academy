import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length } from 'class-validator';

export class UploadProjectFileDto {
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  @Length(1, 300)
  description?: string;
}
