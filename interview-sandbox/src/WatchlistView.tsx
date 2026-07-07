import { memo, useEffect, useRef, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssetsByIds, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'
import { formatPrice } from './CryptoListView'

const LIVE_POLL_MS = 4000

type Direction = 'up' | 'down' | null
const ARROW = { up: '▲', down: '▼' } as const

// Вкладка Watchlist (Арка B). Владеет опросом: ОДИН батч-запрос
// ['watchlist', ids] с refetchInterval тянет живые цены всех выбранных
// (не N запросов). data раздаётся в LiveCard; сумма — производное.
export function WatchlistView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  const onRemove = (asset: CryptoAsset) => dispatch(toggleSelection(asset.id))

  const batch = useQuery({
    queryKey: ['watchlist', selectedIds],
    queryFn: () => fetchAssetsByIds(selectedIds),
    enabled: selectedIds.length > 0,
    refetchInterval: LIVE_POLL_MS,
    placeholderData: keepPreviousData,
  })

  if (selectedIds.length === 0) {
    return (
      <section className="panel">
        <p className="muted">Watchlist is empty. Add assets from the Market tab with ☆.</p>
      </section>
    )
  }

  const byId = new Map((batch.data ?? []).map((asset) => [asset.id, asset]))
  // Пре-инициализация только что добавленного: пока батч с новым id не вернулся,
  // берём засиженный при добавлении (на вкладке Market) снапшот ['asset', id].
  const resolve = (id: string) =>
    byId.get(id) ?? queryClient.getQueryData<CryptoAsset>(['asset', id])

  const total = selectedIds.reduce((sum, id) => sum + (resolve(id)?.price ?? 0), 0)

  return (
    <section className="panel selected">
      <div className="selected-header">
        <h2>Watchlist ({selectedIds.length})</h2>
        <span className="total">Total: {formatPrice(total)}</span>
      </div>
      <ul className="list">
        {selectedIds.map((id) => {
          const asset = resolve(id)
          if (!asset) {
            return (
              <li key={id} className="card card--selected card--skeleton">
                <span className="skeleton skeleton-bar" />
              </li>
            )
          }
          return <LiveCard key={id} asset={asset} loading={batch.isFetching} onRemove={onRemove} />
        })}
      </ul>
    </section>
  )
}

// Карточка watchlist: как CryptoCard, но со стрелкой направления цены (выводим
// из изменения asset.price между рендерами) и тихой полоской обновления.
function LiveCardView({
  asset,
  loading,
  onRemove,
}: {
  asset: CryptoAsset
  loading: boolean
  onRemove: (asset: CryptoAsset) => void
}) {
  const [direction, setDirection] = useState<Direction>(null)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    const prev = lastPrice.current
    if (prev != null && prev !== asset.price) {
      setDirection(asset.price >= prev ? 'up' : 'down')
    }
    lastPrice.current = asset.price
  }, [asset.price])

  return (
    <li className="card card--selected">
      {loading ? <span className="card-loading-bar" aria-hidden="true" /> : null}
      <div className="card-title">
        <span className="card-name">{asset.name}</span>
        <span className="card-symbol">{asset.symbol}</span>
      </div>
      <div className="card-meta">
        <span className="card-price">
          {formatPrice(asset.price)}
          {direction ? (
            <span className={`arrow arrow--${direction}`}>{ARROW[direction]}</span>
          ) : null}
        </span>
        <span className="card-category">{asset.category}</span>
      </div>
      <button className="star star--active" onClick={() => onRemove(asset)} aria-label="Remove from watchlist">
        ★
      </button>
    </li>
  )
}

const LiveCard = memo(LiveCardView)
