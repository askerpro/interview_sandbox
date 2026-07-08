import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssetsByIds, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'
import { formatPrice } from './CryptoListView'

const LIVE_POLL_MS = 4000

export function WatchlistView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  // Стабильная ссылка — иначе memo(LiveCard) пересобирался бы на каждый ре-рендер родителя.
  const onRemove = useCallback(
    (asset: CryptoAsset) => dispatch(toggleSelection(asset.id)),
    [dispatch],
  )

  const batch = useQuery({
    queryKey: ['watchlist', selectedIds],
    queryFn: () => fetchAssetsByIds(selectedIds),
    enabled: selectedIds.length > 0,
    refetchInterval: LIVE_POLL_MS,
    placeholderData: keepPreviousData,
    select: (data) => new Map(data.items.map((asset) => [asset.id, asset])),
  })

  if (selectedIds.length === 0) {
    return (
      <section className="panel">
        <p className="muted">Watchlist is empty. Add assets from the Market tab with ☆.</p>
      </section>
    )
  }

  // Пре-инициализация только что добавленного: пока батч с новым id не вернулся,
  // берём засиженный при добавлении (на вкладке Market) снапшот ['asset', id].
  const getAssetById = (id: string) =>
    batch.data?.get(id) ?? queryClient.getQueryData<CryptoAsset>(['asset', id])

  const total = selectedIds.reduce((sum, id) => sum + (getAssetById(id)?.price ?? 0), 0)

  return (
    <section className="panel selected">
      <div className="selected-header">
        <h2>Watchlist ({selectedIds.length})</h2>
        <span className="total">Total: {formatPrice(total)}</span>
      </div>
      <ul className="list">
        {selectedIds.map((id) => {
          const asset = getAssetById(id)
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

type Direction = 'up' | 'down' | null
const ARROW = { up: '▲', down: '▼' } as const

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
  const [delta, setDelta] = useState<number>(0)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    const prev = lastPrice.current
    if (prev != null && prev !== asset.price) {
      setDirection(asset.price >= prev ? 'up' : 'down')
      setDelta(asset.price - prev)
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
            <>
              <span style={{ marginLeft: 8 }} className={`arrow--${delta > 0 ? 'up' : 'down'}`}>
                {delta > 0 ? '+' : ''}{delta.toFixed(2)}
              </span>
              <span style={{ marginLeft: 4 }} className={`arrow arrow--${direction}`}>
                {ARROW[direction]}
              </span>
            </>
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
