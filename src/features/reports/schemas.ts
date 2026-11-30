import { z } from 'zod'

export const reportParamsSchema = z
  .object({
    parcelaId: z
      .string({ required_error: 'Selecciona una parcela' })
      .min(1, 'Selecciona una parcela'),

    fechaInicio: z
      .string({ required_error: 'La fecha de inicio es obligatoria' })
      .min(1, 'La fecha de inicio es obligatoria'),

    fechaFin: z
      .string({ required_error: 'La fecha de fin es obligatoria' })
      .min(1, 'La fecha de fin es obligatoria'),

    escenariosIds: z
      .array(z.string())
      .min(1, 'Selecciona al menos un escenario de lluvia'),

    incluirMapas: z.boolean(),
    incluirGraficas: z.boolean(),
    incluirEstadisticas: z.boolean(),
    incluirTablas: z.boolean(),

    titulo: z
      .string({ required_error: 'El título del reporte es obligatorio' })
      .min(5, 'El título debe tener al menos 5 caracteres')
      .max(140, 'El título no debe exceder 140 caracteres'),

    observaciones: z
      .string()
      .max(800, 'Las observaciones no pueden exceder 800 caracteres')
      .optional(),
  })
  .refine(
    (data) => {
      if (!data.fechaInicio || !data.fechaFin) return true
      return new Date(data.fechaFin).getTime() >= new Date(data.fechaInicio).getTime()
    },
    {
      message: 'La fecha de fin debe ser igual o posterior a la de inicio',
      path: ['fechaFin'],
    },
  )
  .refine(
    (data) =>
      data.incluirMapas ||
      data.incluirGraficas ||
      data.incluirEstadisticas ||
      data.incluirTablas,
    {
      message: 'Selecciona al menos una sección para incluir en el reporte',
      path: ['incluirTablas'],
    },
  )

export type ReportParamsFormData = z.infer<typeof reportParamsSchema>
