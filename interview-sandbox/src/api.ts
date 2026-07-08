export type CryptoAsset = {
  id: string
  name: string
  symbol: string
  price: number
  category: string
}

const API_BASE = '/api'

async function apiFetch<T>(
  path: string,
  params?: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const query = params && Object.keys(params).length ? '?' + new URLSearchParams(params) : ''
  const response = await fetch(`${API_BASE}${path}${query}`, { signal })
  if (!response.ok) {
    throw new Error(`Request ${path} failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

export type FetchAssetsResponse = {
  items: CryptoAsset[]
  hasMore: boolean
  nextOffset: number
}

/**
 * GET /api/crypto
 *
 * Поддерживаемые Query параметры (опциональные):
 * - search (string) - поиск по подстроке в имени/символе
 * - limit (number) - размер страницы
 * - offset (number) - отступ
 *
 * Успешный ответ (200 OK):
 * {
 *   items: CryptoAsset[];
 *   hasMore: boolean;
 *   nextOffset: number;
 * }
 */
export function fetchAssets(
  params: { search: string; limit?: number; offset?: number },
  signal?: AbortSignal,
): Promise<FetchAssetsResponse> {
  const query: Record<string, string> = {}
  if (params.search.trim()) query.search = params.search.trim()
  if (params.limit !== undefined) query.limit = String(params.limit)
  if (params.offset !== undefined) query.offset = String(params.offset)
  return apiFetch<FetchAssetsResponse>('/crypto', query, signal)
}

/**
 * GET /api/crypto/:id — живой тик цены одного актива.
 */
export function fetchAssetById(id: string, signal?: AbortSignal): Promise<CryptoAsset> {
  return apiFetch<CryptoAsset>(`/crypto/${id}`, undefined, signal)
}

/**
 * GET /api/crypto/batch
 *
 * Поддерживаемые Query параметры:
 * - ids (string) - список id через запятую
 *
 * Успешный ответ (200 OK):
 * {
 *   items: CryptoAsset[];
 * }
 */
export function fetchAssetsByIds(
  ids: string[],
  signal?: AbortSignal,
): Promise<{ items: CryptoAsset[] }> {
  return apiFetch<{ items: CryptoAsset[] }>('/crypto/batch', { ids: ids.join(',') }, signal)
}
