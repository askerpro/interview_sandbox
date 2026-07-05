import { memo, useEffect, useRef } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoAssetByName } from '../api/cryptoApi'

const LIVE_POLL_INTERVAL_MS = 4000

function CryptoCardComponent({
  asset,
  isSelected,
  onToggle,
  onLiveUpdate,
}: {
  asset: CryptoAsset
  isSelected: boolean
  onToggle: (name: string) => void
  onLiveUpdate: (asset: CryptoAsset) => void
}) {
  const arrowRef = useRef<HTMLSpanElement>(null)
  const lastPriceRef = useRef(asset.price)

  // Только выбранные активы опрашиваются отдельно; свежие данные уходят
  // родителю через onLiveUpdate — он же считает "Selected total". Стрелку
  // направления цены рисуем напрямую через ref: это мгновенный индикатор
  // одного тика, заводить под него React state незачем.
  useEffect(() => {
    if (!isSelected) {
      return
    }

    const id = setInterval(() => {
      fetchCryptoAssetByName(asset.name).then((updated) => {
        const isUp = updated.price >= lastPriceRef.current
        arrowRef.current.textContent = isUp ? '▲' : '▼'
        arrowRef.current.className = isUp ? 'price-arrow price-arrow--up' : 'price-arrow price-arrow--down'
        lastPriceRef.current = updated.price
        onLiveUpdate(updated)
      })
    }, LIVE_POLL_INTERVAL_MS)

    return () => clearInterval(id)
  }, [isSelected, asset.name, onLiveUpdate])

  return (
    <li className={isSelected ? 'item item--selected' : 'item'}>
      <div>
        <strong>{asset.name}</strong>
        <div className="meta">
          ${asset.price} / {asset.category} <span ref={arrowRef} className="price-arrow" />
        </div>
      </div>
      <button onClick={() => onToggle(asset.name)}>{isSelected ? 'Remove' : 'Add'}</button>
    </li>
  )
}

export const CryptoCard = memo(CryptoCardComponent)
