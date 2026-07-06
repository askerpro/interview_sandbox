import { memo, useEffect, useRef, useState } from 'react'
import { fetchAssetById, type CryptoAsset } from './api'

const LIVE_POLL_MS = 4000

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
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  direction?: Direction
  onToggle: (id: string) => void
}) {
  return (
    <li className={isSelected ? 'card card--selected' : 'card'}>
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
      <button onClick={() => onToggle(asset.id)}>{isSelected ? 'Remove' : 'Add'}</button>
    </li>
  )
}

// Презентационная карточка. Мемоизирована: при стабильных пропсах (onToggle
// приходит стабильным из useCallback) тик соседней карточки её не ре-рендерит.
export const CryptoCard = memo(CardView)

// Живая карточка выбранного актива. Опрашивает свою цену по id (setInterval с
// cleanup), хранит цену и направление в собственном стейте — колокализация,
// поэтому тик ре-рендерит только эту строку. Наверх отдаёт цену для суммы.
export function LiveCryptoCard({
  id,
  onToggle,
  onPriceChange,
}: {
  id: string
  onToggle: (id: string) => void
  onPriceChange: (id: string, price: number) => void
}) {
  const [asset, setAsset] = useState<CryptoAsset | null>(null)
  const [direction, setDirection] = useState<Direction>(null)
  const lastPrice = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false

    const tick = () => {
      fetchAssetById(id)
        .then((next) => {
          if (cancelled) return
          const prev = lastPrice.current
          setDirection(prev == null ? null : next.price >= prev ? 'up' : 'down')
          lastPrice.current = next.price
          setAsset(next)
          onPriceChange(id, next.price)
        })
        .catch(() => {})
    }

    tick()
    const timer = setInterval(tick, LIVE_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [id, onPriceChange])

  if (!asset) {
    return (
      <li className="card card--selected card--skeleton">
        <span className="skeleton skeleton-bar" />
      </li>
    )
  }

  return <CryptoCard asset={asset} isSelected direction={direction} onToggle={onToggle} />
}
