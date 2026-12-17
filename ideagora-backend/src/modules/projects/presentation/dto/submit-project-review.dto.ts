import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import type { ProjectReviewDecision } from '../../domain/project-repository.js';

export class SubmitProjectReviewDto {
  @IsIn(['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'])
  decision!: ProjectReviewDecision;

  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  @Length(5, 2000)
  comments?: string;
}
