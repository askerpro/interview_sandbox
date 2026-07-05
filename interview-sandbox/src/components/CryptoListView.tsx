import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchCryptoAssets } from '../api/cryptoApi'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setSearch, toggleSelection } from '../store/watchlistSlice'
import { CryptoCard } from './CryptoCard'
import { SelectedAssetsPanel } from './SelectedAssetsPanel'

export function CryptoListView() {
  const dispatch = useAppDispatch()

  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)
  const search = useAppSelector((state) => state.watchlist.search)

  // Список из 35 активов запрашивается один раз целиком, без периодического
  // опроса и без серверной фильтрации по search — иначе выбранный, но не
  // подходящий под текущий поиск актив пропадал бы из ответа сервера, а
  // значит и из SelectedAssetsPanel, даже до клиентской фильтрации.
  // Актуальную цену дальше держат только карточки выбранных активов.
  const cryptoQuery = useQuery({
    queryKey: ['crypto'],
    queryFn: fetchCryptoAssets,
  })

  // Стабильная ссылка на колбэк: CryptoCard мемоизирован и сравнивает пропсы
  // поверхностно — если onToggle пересоздавать инлайн на каждый рендер,
  // memo() никогда не сработает.
  const handleToggle = useCallback(
    (name: string) => dispatch(toggleSelection(name)),
    [dispatch],
  )

  // Карточки в основном списке всегда isSelected={false}, поэтому их эффект
  // polling'а никогда не запускается и onLiveUpdate реально не вызывается —
  // но ссылка всё равно должна быть стабильной, иначе memo() не сработает.
  const noop = useCallback(() => {}, [])

  const assets = cryptoQuery.data ?? []

  // Выбранные активы живут в отдельном компоненте (SelectedAssetsPanel) —
  // не зависят от текущего фильтра, не дублируются в основном списке и не
  // ре-рендерят его при обновлении своих цен.
  const selectedAssets = useMemo(
    () => assets.filter((asset) => selectedIds.includes(asset.name)),
    [assets, selectedIds],
  )

  const filteredUnselectedAssets = useMemo(
    () =>
      assets.filter(
        (asset) =>
          !selectedIds.includes(asset.name) &&
          asset.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [assets, selectedIds, search],
  )

  return (
    <>
      <section className="panel filters">
        <label className="search-field">
          <span>Search assets</span>
          <input
            value={search}
            onChange={(event) => dispatch(setSearch(event.target.value))}
            placeholder="Type to search..."
          />
        </label>
        {cryptoQuery.isError ? (
          <p className="error">API error. Проверь соединение с сервером и CORS.</p>
        ) : null}
      </section>

      <SelectedAssetsPanel assets={selectedAssets} onToggle={handleToggle} />

      <section className="panel">
        <ul className="list">
          {filteredUnselectedAssets.map((asset) => (
            <CryptoCard
              key={asset.name}
              asset={asset}
              isSelected={false}
              onToggle={handleToggle}
              onLiveUpdate={noop}
            />
          ))}
        </ul>
      </section>
    </>
  )
}
