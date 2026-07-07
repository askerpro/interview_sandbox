import { memo, useEffect, useRef, useState } from 'react'
import type { CryptoAsset } from './api'

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 1 ? 4 : 2,
  }).format(price)
}

type Direction = 'up' | 'down' | null

const ARROW = { up: '▲', down: '▼' } as const

// Единственная карточка для списка и для панели выбранного. Всегда принимает
// готовый asset — данные фетчит родитель (список: один bulk-запрос; панель:
// useQueries с поллингом). Направление цены карточка выводит сама из изменения
// asset.price между рендерами; loading — тихая полоска на время обновления.
function CardView({
  asset,
  isSelected,
  loading,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  loading?: boolean
  onToggle: (asset: CryptoAsset) => void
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
            <span className={`arrow arrow--${direction}`}>{ARROW[direction]}</span>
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

// Мемоизирована: при стабильных пропсах тик одной карточки не ре-рендерит соседние.
export const CryptoCard = memo(CardView)
