import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

const REASONS = [
  'SPAM',
  'INAPPROPRIATE',
  'COPYRIGHT',
  'MISLEADING',
  'OTHER',
] as const;

export class ReportProjectDto {
  @IsIn(REASONS, {
    message: 'Selecciona un motivo de denuncia válido.',
  })
  reason!: (typeof REASONS)[number];

  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim() : null,
  )
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  details?: string | null;
}
