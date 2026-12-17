import { Transform } from 'class-transformer';
import { IsEmail, Length } from 'class-validator';

export class ForgotPasswordDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @Length(1, 254)
  email!: string;
}
