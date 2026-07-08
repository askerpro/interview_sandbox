import { assets } from './data.js'

// Искусственная задержка с джиттером. База ~600мс + до ~900мс разброса —
// per-keystroke-запросы ощутимо болезненны (нужен debounce/кэш), а джиттер
// делает гонку ответов наблюдаемой: ранний запрос может вернуться позже позднего.
const LATENCY_BASE_MS = 600
const LATENCY_JITTER_MS = 900

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomLatency() {
  return LATENCY_BASE_MS + Math.floor(Math.random() * LATENCY_JITTER_MS)
}

// Серверная фильтрация: по подстроке в имени/символе.
// Без параметров возвращается весь список — на этом и «горит»
// клиентская фильтрация всего датасета.
export async function findCryptoAssets({ search, limit = 50, offset = 0 } = {}) {
  const normalizedSearch = (search ?? '').trim().toLowerCase()
  
  // Делаем задержку обратно пропорциональной длине запроса.
  // Запрос "b" будет идти ~2 секунды, а "bitcoin" ~0.5 секунды.
  // Это гарантированно воспроизведет гонку: старый долгий запрос
  // перезапишет результаты нового быстрого.
  let delay = randomLatency()
  if (normalizedSearch.length > 0) {
    delay = Math.max(200, 2500 - normalizedSearch.length * 300)
  }
  await wait(delay)

  let filtered = assets
  if (normalizedSearch) {
    filtered = assets.filter((asset) => {
      const haystack = `${asset.name} ${asset.symbol}`.toLowerCase()
      return haystack.includes(normalizedSearch)
    })
  }

  const items = filtered.slice(offset, offset + limit)
  const hasMore = offset + limit < filtered.length
  
  return {
    items,
    hasMore,
    nextOffset: offset + limit
  }
}

function tickPrice(asset) {
  // Живой тик цены: небольшое случайное изменение. Новый объект, без мутации
  // источника, чтобы полный список не «дрейфовал» от опроса цен.
  const changePercent = (Math.random() - 0.5) * 0.06
  const nextPrice = Math.max(0.0001, Number((asset.price * (1 + changePercent)).toFixed(4)))
  return { ...asset, price: nextPrice }
}

export async function findCryptoAssetById(id) {
  await wait(randomLatency())
  const asset = assets.find((item) => item.id === id)
  return asset ? tickPrice(asset) : null
}

// Батч: свежие цены для набора выбранных активов за один round-trip (одна задержка).
export async function findCryptoAssetsByIds(ids) {
  await wait(randomLatency())
  const wanted = new Set(ids)
  return assets.filter((asset) => wanted.has(asset.id)).map(tickPrice)
}
