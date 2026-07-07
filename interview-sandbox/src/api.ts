export type CryptoAsset = {
  id: string
  name: string
  symbol: string
  price: number
  category: string
}

// Ходим на свой же origin — /api проксируется на бэкенд через vite.config.
const API_BASE = '/api'

// Один generic-хелпер вместо трёх почти одинаковых fetch-обёрток.
// Внимание: `as T` — это compile-time-обещание, рантайм-валидации тут нет.
async function apiFetch<T>(path: string, params?: Record<string, string>): Promise<T> {
  const query = params && Object.keys(params).length ? '?' + new URLSearchParams(params) : ''
  const response = await fetch(`${API_BASE}${path}${query}`)
  if (!response.ok) {
    throw new Error(`Request ${path} failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

export function fetchAssets(params: { category: string; search: string }): Promise<CryptoAsset[]> {
  const query: Record<string, string> = {}
  if (params.category && params.category !== 'All') query.category = params.category
  if (params.search.trim()) query.search = params.search.trim()
  return apiFetch<CryptoAsset[]>('/crypto', query)
}

// Батч свежих цен для выбранных активов — один запрос на весь watchlist.
export function fetchAssetsByIds(ids: string[]): Promise<CryptoAsset[]> {
  return apiFetch<CryptoAsset[]>('/crypto/batch', { ids: ids.join(',') })
}

export function fetchCategories(): Promise<string[]> {
  return apiFetch<string[]>('/categories')
}
