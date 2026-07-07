import { memo } from 'react'
import type { CryptoAsset } from './api'

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 1 ? 4 : 2,
  }).format(price)
}

// Карточка списка (Market): презентационная, мемоизирована. Живого обновления
// и анимаций тут нет — это забота LiveCard на вкладке Watchlist.
function CardView({
  asset,
  isSelected,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  return (
    <li className={isSelected ? 'card card--selected' : 'card'}>
      <div className="card-title">
        <span className="card-name">{asset.name}</span>
        <span className="card-symbol">{asset.symbol}</span>
      </div>
      <div className="card-meta">
        <span className="card-price">{formatPrice(asset.price)}</span>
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

export const CryptoCard = memo(CardView)
