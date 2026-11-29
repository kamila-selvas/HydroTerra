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

export const eventoLluviaSchema = z
  .object({
    estacionId: z
      .string({ required_error: 'Selecciona una estación meteorológica' })
      .min(1, 'Selecciona una estación meteorológica'),

    parcelaId: z.string().optional(),

    fechaInicio: z
      .string({ required_error: 'La fecha y hora de inicio son obligatorias' })
      .min(1, 'La fecha y hora de inicio son obligatorias'),

    fechaFin: z
      .string({ required_error: 'La fecha y hora de fin son obligatorias' })
      .min(1, 'La fecha y hora de fin son obligatorias'),

    precipitacion_mm: z.coerce
      .number({
        required_error: 'La precipitación acumulada es obligatoria',
        invalid_type_error: 'Ingresa un valor numérico válido en mm',
      })
      .min(0, 'La precipitación no puede ser negativa (mín. 0 mm)')
      .max(1000, 'La precipitación máxima permitida es 1 000 mm'),

    intensidadMax_mmh: z.coerce
      .number({
        required_error: 'La intensidad es obligatoria',
        invalid_type_error: 'Ingresa un valor numérico válido en mm/h',
      })
      .min(0, 'La intensidad no puede ser negativa (mín. 0 mm/h)')
      .max(500, 'La intensidad máxima permitida es 500 mm/h'),

    notas: z
      .string()
      .max(500, 'Las notas no pueden exceder 500 caracteres')
      .optional(),
  })
  .refine(
    (data) => {
      if (!data.fechaInicio || !data.fechaFin) return true
      return new Date(data.fechaFin).getTime() > new Date(data.fechaInicio).getTime()
    },
    {
      message: 'La fecha/hora de fin debe ser posterior a la de inicio',
      path: ['fechaFin'],
    },
  )

export type EventoLluviaFormData = z.infer<typeof eventoLluviaSchema>
