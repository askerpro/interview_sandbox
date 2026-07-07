export type CryptoAsset = {
  id: string
  name: string
  symbol: string
  price: number
  category: string
}

const API_BASE = '/api'

async function apiFetch<T>(path: string, params?: Record<string, string>): Promise<T> {
  const query = params && Object.keys(params).length ? '?' + new URLSearchParams(params) : ''
  const response = await fetch(`${API_BASE}${path}${query}`)
  if (!response.ok) {
    throw new Error(`Request ${path} failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

export function fetchAssets(params: { search: string }): Promise<CryptoAsset[]> {
  const query: Record<string, string> = {}
  if (params.search.trim()) query.search = params.search.trim()
  return apiFetch<CryptoAsset[]>('/crypto', query)
}

export function fetchAssetsByIds(ids: string[]): Promise<CryptoAsset[]> {
  return apiFetch<CryptoAsset[]>('/crypto/batch', { ids: ids.join(',') })
}
