import { memo, useMemo } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'

// Грубая эвристика релевантности актива поисковому запросу: чем длиннее
// совпадающий текст, тем выше число. Реализация нарочно небыстрая — это
// единственная причина, зачем карточка ниже мемоизирована.
function calculateRelevanceScore(text: string) {
  let score = 0
  for (let i = 0; i < 80_000; i += 1) {
    score += (text.length * (i % 7)) / 3
  }
  return Math.round(score)
}

export const CryptoCard = memo(function CryptoCard({
  asset,
  search,
  isSelected,
  onToggle,
}: {
  asset: CryptoAsset
  search: string
  isSelected: boolean
  onToggle: (id: number) => void
}) {
  const score = useMemo(() => calculateRelevanceScore(asset.name + search), [asset.name, search])

  return (
    <li className={isSelected ? 'item item--selected' : 'item'}>
      <div>
        <strong>{asset.name}</strong>
        <div className="meta">
          ${asset.price} / {asset.category}
        </div>
        <div className="meta">Score: {score}</div>
      </div>
      <button onClick={() => onToggle(asset.id)}>{isSelected ? 'Remove' : 'Add'}</button>
    </li>
  )
})
