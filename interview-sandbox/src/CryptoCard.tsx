import { memo, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAssetById, type CryptoAsset } from './api'

export const LIVE_POLL_MS = 4000

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 1 ? 4 : 2,
  }).format(price)
}

type Direction = 'up' | 'down' | null

function CardView({
  asset,
  isSelected,
  direction,
  loading,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  direction?: Direction
  loading?: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  return (
    <li className={isSelected ? 'card card--selected' : 'card'}>
      {loading ? <span className="card-loading-bar" aria-hidden="true" /> : null}
      <div className="card-title">
        <span className="card-name">{asset.name}</span>
        <span className="card-symbol">{asset.symbol}</span>
      </div>
      <div className="card-meta">
        <span className="card-price">
          {formatPrice(asset.price)}
          {direction ? (
            <span className={`arrow arrow--${direction}`}>{direction === 'up' ? '▲' : '▼'}</span>
          ) : null}
        </span>
        <span className="card-category">{asset.category}</span>
      </div>
      <button
        className={isSelected ? 'star star--active' : 'star'}
        onClick={() => onToggle(asset)}
        aria-label={isSelected ? 'Remove from watchlist' : 'Add to watchlist'}
        aria-pressed={isSelected}
      >
        {isSelected ? '★' : '☆'}
      </button>
    </li>
  )
}

// Презентационная карточка. Мемоизирована: при стабильных пропсах (onToggle
// приходит стабильным из useCallback) тик соседней карточки её не ре-рендерит.
export const CryptoCard = memo(CardView)

// Живая карточка выбранного актива. Данные читает из кэша RQ по id — объект туда
// засижен в момент добавления, поэтому карточка сразу с данными, без скелетона.
// refetchInterval сам тянет свежую цену; направление держим в локальном ref.
// Данные видны сразу, поэтому обновление помечаем лишь тихой полоской (isFetching).
export function LiveCryptoCard({
  id,
  onToggle,
}: {
  id: string
  onToggle: (asset: CryptoAsset) => void
}) {
  const { data: asset, isFetching } = useQuery({
    queryKey: ['asset', id],
    queryFn: () => fetchAssetById(id),
    refetchInterval: LIVE_POLL_MS,
  })

  const [direction, setDirection] = useState<Direction>(null)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    if (!asset) return
    const prev = lastPrice.current
    if (prev != null && prev !== asset.price) {
      setDirection(asset.price >= prev ? 'up' : 'down')
    }
    lastPrice.current = asset.price
  }, [asset])

  // Фолбэк, если карточку отрендерили без засиженного кэша (прямой переход).
  if (!asset) {
    return (
      <li className="card card--selected card--skeleton">
        <span className="skeleton skeleton-bar" />
      </li>
    )
  }

  return (
    <CryptoCard asset={asset} isSelected direction={direction} loading={isFetching} onToggle={onToggle} />
  )
}
