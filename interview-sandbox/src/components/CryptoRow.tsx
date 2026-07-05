import { useEffect } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoAssetById } from '../api/cryptoApi'
import { CryptoCard } from './CryptoCard'

const LIVE_POLL_INTERVAL_MS = 4000

export function CryptoRow({
  asset,
  search,
  isSelected,
  isLiveUpdatesOn,
  onToggle,
  onLiveUpdate,
}: {
  asset: CryptoAsset
  search: string
  isSelected: boolean
  isLiveUpdatesOn: boolean
  onToggle: (id: number) => void
  onLiveUpdate: (asset: CryptoAsset) => void
}) {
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

  return <CryptoCard asset={asset} search={search} isSelected={isSelected} onToggle={onToggle} />
}
