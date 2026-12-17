import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

const ACTIONS = ['HIDE', 'RESTORE', 'DISMISS', 'ESCALATE'] as const;

export class ModerateProjectReportDto {
  @IsIn(ACTIONS, {
    message: 'Selecciona una acción de moderación válida.',
  })
  action!: (typeof ACTIONS)[number];

  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim() : null,
  )
  @IsOptional()
  @IsString()
  @Length(1, 500)
  resolution?: string | null;
}
