export interface BloqueConsola {
  id: string
  titulo: string
  nota?: string
  comandos: string[]
  verifica?: string
  accionId?: string
}

export interface PasoConsola {
  id: string
  numero: number
  titulo: string
  resumen: string
  bloques: BloqueConsola[]
  esCierre?: boolean
}
