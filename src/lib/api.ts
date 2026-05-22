'use client'

import { useAppStore } from './store'

const API_BASE = '/api'

class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

async function request(method: string, path: string, data?: unknown) {
  const token = useAppStore.getState().authToken
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  })

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`
    try {
      const err = await res.json()
      message = err.error || err.message || message
    } catch {}
    throw new ApiError(message, res.status)
  }

  // For blob responses (Excel export)
  const contentType = res.headers.get('content-type')
  if (contentType && (contentType.includes('spreadsheet') || contentType.includes('octet-stream'))) {
    return res.blob()
  }

  return res.json()
}

export const api = {
  get: (path: string) => request('GET', path),
  post: (path: string, data?: unknown) => request('POST', path, data),
  put: (path: string, data?: unknown) => request('PUT', path, data),
  delete: (path: string) => request('DELETE', path),
}

export async function apiFetch(path: string, options?: RequestInit) {
  const token = useAppStore.getState().authToken
  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options?.headers as Record<string, string>) },
  })

  return res
}

export { ApiError }
