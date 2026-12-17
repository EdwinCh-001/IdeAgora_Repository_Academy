import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';
import type { ProjectFeedbackCategory } from '../../domain/project-repository.js';

export class AddProjectFeedbackDto {
  @IsIn([
    'DOCUMENTATION',
    'CONTENT',
    'METHODOLOGY',
    'RESULTS',
    'TECHNICAL',
  ])
  category!: ProjectFeedbackCategory;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 2000)
  body!: string;
}
