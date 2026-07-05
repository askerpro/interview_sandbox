import { memo, useEffect, useState } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoAssetById, fetchCryptoRiskScore } from '../api/cryptoApi'

const LIVE_POLL_INTERVAL_MS = 4000

export const CryptoCard = memo(function CryptoCard({
  asset,
  isSelected,
  isLiveUpdatesOn,
  onToggle,
  onLiveUpdate,
}: {
  asset: CryptoAsset
  isSelected: boolean
  isLiveUpdatesOn: boolean
  onToggle: (id: number) => void
  onLiveUpdate: (asset: CryptoAsset) => void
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

  // Только выбранные активы опрашиваются отдельно; свежие данные уходят
  // родителю через onLiveUpdate — он же считает "Selected total", так что
  // сумма и то, что нарисовано в строке, не должны разойтись.
  useEffect(() => {
    if (!isSelected || !isLiveUpdatesOn) {
      return
    }

    const id = setInterval(() => {
      fetchCryptoAssetById(asset.id).then(onLiveUpdate)
    }, LIVE_POLL_INTERVAL_MS)

    return () => clearInterval(id)
  }, [isSelected, isLiveUpdatesOn, asset.id, onLiveUpdate])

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
