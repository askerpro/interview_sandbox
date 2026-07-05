import type { CryptoAsset } from '../data/mockCryptoAssets'

const API_BASE = 'http://localhost:3001'

export async function checkHealth(): Promise<{ ok: boolean }> {
  const response = await fetch(`${API_BASE}/api/health`)

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`)
  }

  return response.json() as Promise<{ ok: boolean }>
}

export async function fetchCryptoAssets(): Promise<CryptoAsset[]> {
  const response = await fetch(`${API_BASE}/api/crypto`)

  if (!response.ok) {
    throw new Error(`Failed to load crypto assets: ${response.status}`)
  }

  return response.json() as Promise<CryptoAsset[]>
}

export async function fetchCryptoAssetByName(name: string): Promise<CryptoAsset> {
  const response = await fetch(`${API_BASE}/api/crypto/${encodeURIComponent(name)}`)

  if (!response.ok) {
    throw new Error(`Failed to load crypto asset ${name}: ${response.status}`)
  }

  return response.json() as Promise<CryptoAsset>
}
