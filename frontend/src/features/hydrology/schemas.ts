import { z } from 'zod';

const requiredFiniteNumber = (campo: string) =>
  z
    .number({
      required_error: `Ingresa un valor válido para ${campo}.`,
      invalid_type_error: `Ingresa un valor numérico válido para ${campo}.`,
    })
    .finite(`El valor de ${campo} debe ser un número finito.`);

export const simulationFormSchema = z.object({
  metodo: z.enum(['SCS-CN', 'Racional'], {
    errorMap: () => ({ message: 'Selecciona el método hidrológico (SCS-CN o Método Racional).' }),
  }),
  precipitacion_mm: requiredFiniteNumber('la precipitación P')
    .gt(0, 'La precipitación P debe ser mayor que 0 mm.')
    .max(1000, 'La precipitación P no puede exceder 1,000 mm en un solo evento.'),
  intensidad_mmh: requiredFiniteNumber('la intensidad I')
    .gt(0, 'La intensidad debe ser mayor que 0 mm/h.')
    .max(500, 'La intensidad no puede exceder 500 mm/h.'),
  duracion_h: requiredFiniteNumber('la duración')
    .gt(0, 'La duración debe ser mayor que 0 h.')
    .max(72, 'La duración no puede superar 72 h.'),
  cn: requiredFiniteNumber('el número de curva CN')
    .min(30, 'El número de curva CN debe estar entre 30 y 100.')
    .max(100, 'El número de curva CN debe estar entre 30 y 100.'),
  coeficienteC: requiredFiniteNumber('el coeficiente de escorrentía C')
    .min(0.01, 'El coeficiente de escorrentía C debe ser al menos 0.01.')
    .max(1, 'El coeficiente de escorrentía C no puede superar 1.00.'),
  area_ha: requiredFiniteNumber('el área de la parcela')
    .gt(0, 'Selecciona una parcela activa con área válida mayor que 0 ha.'),
});

export type SimulationFormValues = z.infer<typeof simulationFormSchema>;
