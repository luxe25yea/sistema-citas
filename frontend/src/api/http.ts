import type { ApiErrorBody } from '../types'

/**
 * Error de transporte/HTTP con el status y el cuerpo ya interpretados,
 * para que la UI pueda distinguir 400 / 404 / 409 / 503 sin adivinar.
 */
export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody | null

  constructor(status: number, body: ApiErrorBody | null) {
    const message = resolveMessage(status, body)
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }

  /** Errores por campo devueltos por Bean Validation (solo en 400) */
  get fieldErrors(): Record<string, string> {
    return this.body?.errors ?? {}
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Los datos enviados no son válidos.',
  404: 'No se encontró la información solicitada.',
  409: 'Ya existe un registro con esos datos.',
  500: 'Ocurrió un problema interno. Intenta de nuevo más tarde.',
  503: 'No es posible completar la solicitud en este momento. Intenta de nuevo.',
}

function resolveMessage(status: number, body: ApiErrorBody | null): string {
  const fromBody = body?.message?.trim()
  if (fromBody) return fromBody
  if (status === 0) return 'No pudimos conectar con el sistema. Verifica tu conexión e inténtalo de nuevo.'
  return STATUS_MESSAGES[status] ?? 'No se pudo completar la solicitud. Intenta de nuevo.'
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/**
 * Wrapper de fetch: JSON automático, cuerpo vacío (204) y errores tipados.
 * Las rutas son relativas (/api/...) y las resuelve el proxy de Vite o nginx.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch {
    throw new ApiError(0, null)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const rawText = await response.text()
  let parsed: unknown = null
  if (rawText) {
    try {
      parsed = JSON.parse(rawText)
    } catch {
      parsed = { message: rawText }
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, (parsed as ApiErrorBody) ?? null)
  }

  return parsed as T
}

/** Texto listo para mostrar en pantalla a partir de cualquier error capturado. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado.'
}
