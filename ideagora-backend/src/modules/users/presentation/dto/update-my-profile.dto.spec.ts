import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateMyProfileDto } from './update-my-profile.dto.js';

const immutableFields = ['email', 'role', 'universityId'];

describe('UpdateMyProfileDto', () => {
  it('accepts editable profile fields and normalizes interests', async () => {
    const dto = plainToInstance(UpdateMyProfileDto, {
      firstName: '  Ana ',
      lastName: 'Pérez',
      phone: '+593 99 123 4567',
      jobTitle: 'Investigadora',
      interestIds: JSON.stringify([
        '11111111-1111-4111-8111-111111111111',
      ]),
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors).toHaveLength(0);
    expect(dto.firstName).toBe('Ana');
    expect(dto.interestIds).toEqual([
      '11111111-1111-4111-8111-111111111111',
    ]);
  });

  it('rejects attempts to modify the institutional email, role or university', async () => {
    for (const field of immutableFields) {
      const dto = plainToInstance(UpdateMyProfileDto, {
        firstName: 'Ana',
        [field]: 'valor-no-permitido',
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });

      expect(
        errors.some(
          (error) =>
            error.property === field &&
            error.constraints?.whitelistValidation,
        ),
      ).toBe(true);
    }
  });

  it('rejects invalid interest identifiers', async () => {
    const dto = plainToInstance(UpdateMyProfileDto, {
      interestIds: ['no-es-un-uuid'],
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors.some((error) => error.property === 'interestIds')).toBe(true);
  });
});
