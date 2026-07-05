import { useEffect, useState } from 'react'
import type { CryptoAsset } from '../data/mockCryptoAssets'
import { fetchCryptoAssetById } from '../api/cryptoApi'
import { CryptoCard } from './CryptoCard'

const LIVE_POLL_INTERVAL_MS = 4000

export function CryptoRow({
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
  const [liveAsset, setLiveAsset] = useState<CryptoAsset | null>(null)

  // Пока актив выбран, держим его цену свежей отдельным опросом бэкенда —
  // список целиком обновляется реже (см. CryptoListView), а выбранные
  // пользователем активы должны тикать сами по себе.
  useEffect(() => {
    if (!isSelected) {
      setLiveAsset(null)
      return
    }

    const id = setInterval(() => {
      fetchCryptoAssetById(asset.id).then(setLiveAsset)
    }, LIVE_POLL_INTERVAL_MS)

    return () => clearInterval(id)
  }, [isSelected, asset.id])

  return (
    <CryptoCard asset={liveAsset ?? asset} search={search} isSelected={isSelected} onToggle={onToggle} />
  )
}
