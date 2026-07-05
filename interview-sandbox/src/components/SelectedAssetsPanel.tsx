import { useCallback, useState } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { CryptoCard } from './CryptoCard'

export function SelectedAssetsPanel({
  assets,
  onToggle,
}: {
  assets: CryptoAsset[]
  onToggle: (name: string) => void
}) {
  // Живые цены выбранных активов живут здесь, а не в CryptoListView — так
  // обновление одной строки ре-рендерит только эту панель, а не весь список
  // и фильтры рядом.
  const [liveOverrides, setLiveOverrides] = useState<Record<string, CryptoAsset>>({})

  const handleLiveUpdate = useCallback((updated: CryptoAsset) => {
    setLiveOverrides((prev) => ({ ...prev, [updated.name]: updated }))
  }, [])

  const liveAssets = assets.map((asset) => liveOverrides[asset.name] ?? asset)

  if (liveAssets.length === 0) {
    return null
  }

  const total = liveAssets.reduce((sum, asset) => sum + asset.price, 0)

  return (
    <section className="panel selected-panel">
      <div className="selected-panel-header">
        <h2>Selected ({liveAssets.length})</h2>
        <p className="total">Total: ${total.toFixed(2)}</p>
      </div>
      <ul className="list">
        {liveAssets.map((asset) => (
          <CryptoCard
            key={asset.name}
            asset={asset}
            isSelected
            onToggle={onToggle}
            onLiveUpdate={handleLiveUpdate}
          />
        ))}
      </ul>
    </section>
  )
}
