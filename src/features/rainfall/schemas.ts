import { z } from 'zod'

export const estacionSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio' })
    .min(3, 'Mínimo 3 caracteres')
    .max(100, 'Máximo 100 caracteres'),

  clave: z
    .string({ required_error: 'La clave es obligatoria' })
    .min(2, 'Mínimo 2 caracteres')
    .max(20, 'Máximo 20 caracteres')
    .regex(/^[A-Z0-9-]+$/, 'Solo mayúsculas, números y guiones (ej. CHIS-001)'),

  lat: z.coerce
    .number({ invalid_type_error: 'Ingresa un número válido' })
    .min(-90, 'Latitud mínima: -90°')
    .max(90, 'Latitud máxima: 90°'),

  lng: z.coerce
    .number({ invalid_type_error: 'Ingresa un número válido' })
    .min(-180, 'Longitud mínima: -180°')
    .max(180, 'Longitud máxima: 180°'),

  altitud_m: z.coerce
    .number({ invalid_type_error: 'Ingresa un número válido' })
    .min(0, 'La altitud no puede ser negativa')
    .max(9000, 'Altitud máxima: 9 000 m'),

  municipio: z
    .string({ required_error: 'El municipio es obligatorio' })
    .min(2, 'Mínimo 2 caracteres')
    .max(80, 'Máximo 80 caracteres'),

  estado: z.string().min(2).max(60).default('Chiapas'),

  operador: z
    .string({ required_error: 'El operador es obligatorio' })
    .min(2, 'Mínimo 2 caracteres')
    .max(80, 'Máximo 80 caracteres'),

  descripcion: z.string().max(500, 'Máximo 500 caracteres').optional(),
})

export type EstacionFormData = z.infer<typeof estacionSchema>
