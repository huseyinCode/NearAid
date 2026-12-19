export class ApiError extends Error {
  status: number
  /** All validation errors, when the server returned more than one. */
  errors: string[]

  constructor(message: string, status: number, errors: string[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options

  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }

  let data: unknown = null
  try {
    data = await response.json()
  } catch {
    // Empty or non-JSON body
  }

  if (!response.ok) {
    const payload = (data ?? {}) as { error?: unknown; errors?: unknown }
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : 'Something went wrong. Please try again.'
    const errors = Array.isArray(payload.errors)
      ? payload.errors.filter((item): item is string => typeof item === 'string')
      : []
    throw new ApiError(message, response.status, errors)
  }

  return data as T
}
