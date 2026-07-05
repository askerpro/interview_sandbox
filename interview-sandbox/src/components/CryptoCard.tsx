import { memo, useEffect, useState } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoRiskScore } from '../api/cryptoApi'

export const CryptoCard = memo(function CryptoCard({
  asset,
  isSelected,
  onToggle,
}: {
  asset: CryptoAsset
  isSelected: boolean
  onToggle: (id: number) => void
}) {
  const [riskScore, setRiskScore] = useState<number | null>(null)

  // Risk score считает бэкенд-сервис (в реальной системе — по истории
  // волатильности), это настоящий сетевой запрос, а не локальное
  // вычисление. Поэтому карточку стоит мемоизировать: без этого она будет
  // дёргать бэкенд на каждый чужой ре-рендер списка, а не только когда
  // реально сменился актив.
  useEffect(() => {
    fetchCryptoRiskScore(asset.id).then(setRiskScore)
  }, [asset.id])

  return (
    <li className={isSelected ? 'item item--selected' : 'item'}>
      <div>
        <strong>{asset.name}</strong>
        <div className="meta">
          ${asset.price} / {asset.category}
        </div>
        <div className="meta">Risk score: {riskScore ?? '...'}</div>
      </div>
      <button onClick={() => onToggle(asset.id)}>{isSelected ? 'Remove' : 'Add'}</button>
    </li>
  )
})
