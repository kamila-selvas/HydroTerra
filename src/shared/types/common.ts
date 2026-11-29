// ─── Tipos compartidos entre features ─────────────────────────────────────────

export type DataSource = 'medido' | 'estimado'

export interface Coordenadas {
  lat: number
  lng: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
