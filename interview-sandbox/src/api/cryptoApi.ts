import type { CryptoAsset } from '../data/mockCryptoAssets'

const API_BASE = 'http://localhost:3001'

export async function checkHealth(): Promise<{ ok: boolean }> {
  const response = await fetch(`${API_BASE}/api/health`)

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}

export async function fetchCryptoAssets(search: string): Promise<CryptoAsset[]> {
  const params = new URLSearchParams({ search })
  const response = await fetch(`${API_BASE}/api/crypto?${params.toString()}`)

  if (!response.ok) {
    throw new Error(`Failed to load crypto assets: ${response.status}`)
  }

  return response.json() as Promise<CryptoAsset[]>
}

export async function fetchCryptoAssetById(id: number): Promise<CryptoAsset> {
  const response = await fetch(`${API_BASE}/api/crypto/${id}`)

  if (!response.ok) {
    throw new Error(`Failed to load crypto asset ${id}: ${response.status}`)
  }

  return response.json() as Promise<CryptoAsset>
}

export async function refreshCryptoPrices(): Promise<{ ok: boolean }> {
  const response = await fetch(`${API_BASE}/api/refresh`, {
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Failed to refresh crypto prices: ${response.status}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}
