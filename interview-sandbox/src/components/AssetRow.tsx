import type { Asset } from '../data/mockAssets'

// Грубая эвристика релевантности актива поисковому запросу: чем длиннее
// совпадающий текст, тем выше число.
function calculateRelevanceScore(text: string) {
  let score = 0
  for (let i = 0; i < 80_000; i += 1) {
    score += (text.length * (i % 7)) / 3
  }
  return Math.round(score)
}

export function AssetRow({
  asset,
  search,
  isSelected,
  onToggle,
}: {
  asset: Asset
  search: string
  isSelected: boolean
  onToggle: (id: number) => void
}) {
  const score = calculateRelevanceScore(asset.name + search)

  return (
    <li className="item">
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
}
