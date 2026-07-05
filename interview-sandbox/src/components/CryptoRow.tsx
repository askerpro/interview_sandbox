import { useEffect, useState } from 'react'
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
}: {
  asset: CryptoAsset
  search: string
  isSelected: boolean
  isLiveUpdatesOn: boolean
  onToggle: (id: number) => void
}) {
  const [liveAsset, setLiveAsset] = useState<CryptoAsset | null>(null)

  // Только выбранные активы опрашиваются отдельно и держат свежую цену;
  // остальной список остаётся таким, каким получен при первом рендере.
  useEffect(() => {
    if (!isSelected || !isLiveUpdatesOn) {
      setLiveAsset(null)
      return
    }

    const id = setInterval(() => {
      fetchCryptoAssetById(asset.id).then(setLiveAsset)
    }, LIVE_POLL_INTERVAL_MS)

    return () => clearInterval(id)
  }, [isSelected, isLiveUpdatesOn, asset.id])

  return (
    <CryptoCard asset={liveAsset ?? asset} search={search} isSelected={isSelected} onToggle={onToggle} />
  )
}
