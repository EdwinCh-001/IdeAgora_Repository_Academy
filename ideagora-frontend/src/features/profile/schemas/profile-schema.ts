import { z } from 'zod'

const phonePattern = /^[+\d\s()-]*$/

export const profileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Ingresa tus nombres.')
    .max(100, 'Máximo 100 caracteres.'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Ingresa tus apellidos.')
    .max(100, 'Máximo 100 caracteres.'),
  phone: z
    .string()
    .max(20, 'Máximo 20 caracteres.')
    .refine(
      (value) => value === '' || phonePattern.test(value),
      'El teléfono solo puede incluir números, espacios y signos.',
    ),
  jobTitle: z.string().max(120, 'Máximo 120 caracteres.'),
})

export type ProfileFormValues = z.infer<typeof profileSchema>
