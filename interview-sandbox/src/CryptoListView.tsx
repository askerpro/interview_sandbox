import { useCallback, useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssets, fetchAssetsByIds, fetchCategories, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'
import { CryptoCard, formatPrice } from './CryptoCard'

const MAX_RENDERED = 100
const LIVE_POLL_MS = 4000

// Локальный дебаунс: в queryKey уходит уже устоявшееся значение, а не каждый
// набранный символ — иначе на каждый keystroke летит медленный запрос.
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function CryptoListView() {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  // Состояние фильтра — локальное (client state). Список — server state в кэше RQ.
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)

  // Сидируем объект в кэш ['asset', id] → карточка выбранного сразу с данными;
  // в стор кладём только id.
  const onToggle = useCallback(
    (asset: CryptoAsset) => {
      queryClient.setQueryData(['asset', asset.id], asset)
      dispatch(toggleSelection(asset.id))
    },
    [dispatch, queryClient],
  )

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories })

  // Динамический queryKey: фильтрация на сервере, RQ кэширует по ключу и сам
  // гасит гонку ответов (устаревший ключ не перетирает актуальный).
  const assetsQuery = useQuery({
    queryKey: ['assets', category, debouncedSearch],
    queryFn: () => fetchAssets({ category, search: debouncedSearch }),
    placeholderData: (previous) => previous,
  })

  const visibleAssets = useMemo(
    () => (assetsQuery.data ?? []).filter((asset) => !selectedIds.includes(asset.id)),
    [assetsQuery.data, selectedIds],
  )

  const categories = ['All', ...(categoriesQuery.data ?? [])]

  // «Занят» = ввод обогнал запрос (идёт дебаунс) ИЛИ запрос уже летит.
  // Так индикатор зажигается с первого нажатия и гаснет только с приходом данных.
  const isSearchPending = search !== debouncedSearch
  const isBusy = (isSearchPending || assetsQuery.isFetching) && !assetsQuery.isLoading

  return (
    <main className="container">
      <FilterBar
        categories={categories}
        category={category}
        onCategory={setCategory}
        search={search}
        onSearch={setSearch}
        busy={isBusy}
      />

      <SelectedPanel selectedIds={selectedIds} onToggle={onToggle} />

      <AssetList
        assets={visibleAssets}
        isError={assetsQuery.isError}
        isLoading={assetsQuery.isLoading}
        busy={isBusy}
        onToggle={onToggle}
      />
    </main>
  )
}

// Фильтры: чипы категорий + поиск. Состояние фильтра живёт в родителе,
// сюда приходит пропсами — компонент презентационный.
function FilterBar({
  categories,
  category,
  onCategory,
  search,
  onSearch,
  busy,
}: {
  categories: string[]
  category: string
  onCategory: (name: string) => void
  search: string
  onSearch: (value: string) => void
  busy: boolean
}) {
  return (
    <section className="panel filters">
      <div className="chips">
        {categories.map((name) => (
          <button
            key={name}
            className={name === category ? 'chip chip--active' : 'chip'}
            onClick={() => onCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="search-row">
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by name or symbol…"
        />
        {/* Спиннер у инпута зажигается сразу с началом дебаунса */}
        {busy ? <span className="spinner" role="status" aria-label="Updating" /> : null}
      </div>
    </section>
  )
}

// Основной список: обрабатывает error / холодный старт (скелетон) / данные.
// Данные приходят готовыми — сам ничего не фетчит.
function AssetList({
  assets,
  isError,
  isLoading,
  busy,
  onToggle,
}: {
  assets: CryptoAsset[]
  isError: boolean
  isLoading: boolean
  busy: boolean
  onToggle: (asset: CryptoAsset) => void
}) {
  return (
    <section className="panel">
      {isError ? (
        <p className="error">Failed to load assets. Is the API running?</p>
      ) : isLoading ? (
        // Холодный старт: данных ещё нет → скелетон-строки на месте контента
        <ul className="list">
          {Array.from({ length: 6 }).map((_, index) => (
            <li key={index} className="card card--skeleton">
              <span className="skeleton skeleton-bar" />
            </li>
          ))}
        </ul>
      ) : (
        <>
          {/* Яркая индетерминантная полоса — однозначный сигнал «идёт запрос» */}
          <div className={busy ? 'progress progress--on' : 'progress'} aria-hidden="true">
            <span className="progress-bar" />
          </div>
          <p className="muted">
            {assets.length} assets
            {assets.length > MAX_RENDERED ? ` (showing ${MAX_RENDERED})` : ''}
          </p>
          <ul className={busy ? 'list list--updating' : 'list'}>
            {assets.slice(0, MAX_RENDERED).map((asset) => (
              <CryptoCard key={asset.id} asset={asset} isSelected={false} onToggle={onToggle} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

// Панель выбранного владеет опросом: ОДИН батч-запрос ['watchlist', ids] с
// refetchInterval тянет живые цены сразу для всех выбранных (не N запросов).
// Данные раздаются в презентационные CryptoCard; сумма — производное.
function SelectedPanel({
  selectedIds,
  onToggle,
}: {
  selectedIds: string[]
  onToggle: (asset: CryptoAsset) => void
}) {
  const queryClient = useQueryClient()

  const batch = useQuery({
    queryKey: ['watchlist', selectedIds],
    queryFn: () => fetchAssetsByIds(selectedIds),
    enabled: selectedIds.length > 0,
    refetchInterval: LIVE_POLL_MS,
    placeholderData: keepPreviousData,
  })

  if (selectedIds.length === 0) return null

  const byId = new Map((batch.data ?? []).map((asset) => [asset.id, asset]))
  // Пре-инициализация только что добавленного: пока батч с новым id не вернулся,
  // берём засиженный при добавлении снапшот ['asset', id].
  const resolve = (id: string) =>
    byId.get(id) ?? queryClient.getQueryData<CryptoAsset>(['asset', id])

  const total = selectedIds.reduce((sum, id) => sum + (resolve(id)?.price ?? 0), 0)

  return (
    <section className="panel selected">
      <div className="selected-header">
        <h2>Selected ({selectedIds.length})</h2>
        <span className="total">Total: {formatPrice(total)}</span>
      </div>
      <ul className="list">
        {selectedIds.map((id) => {
          const asset = resolve(id)
          if (!asset) {
            return (
              <li key={id} className="card card--selected card--skeleton">
                <span className="skeleton skeleton-bar" />
              </li>
            )
          }
          return (
            <CryptoCard
              key={id}
              asset={asset}
              isSelected
              loading={batch.isFetching}
              onToggle={onToggle}
            />
          )
        })}
      </ul>
    </section>
  )
}
