import type { Asset } from '../data/mockAssets'

const API_BASE = 'http://localhost:3001'

export async function checkHealth(): Promise<{ ok: boolean }> {
  const response = await fetch(`${API_BASE}/api/health`)

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}

export async function fetchAssets(search: string): Promise<Asset[]> {
  const params = new URLSearchParams({ search })
  const response = await fetch(`${API_BASE}/api/assets?${params.toString()}`)

  if (!response.ok) {
    throw new Error(`Failed to load assets: ${response.status}`)
  }

  return response.json() as Promise<Asset[]>
}

export async function refreshPrices(): Promise<{ ok: boolean }> {
  const response = await fetch(`${API_BASE}/api/refresh`, {
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Failed to refresh prices: ${response.status}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}
