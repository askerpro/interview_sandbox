import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAssetById, fetchAssets, fetchCategories, type CryptoAsset } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'
import { CryptoCard, LiveCryptoCard, formatPrice, LIVE_POLL_MS } from './CryptoCard'

const MAX_RENDERED = 100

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
    <>
      <section className="panel filters">
        <div className="chips">
          {categories.map((name) => (
            <button
              key={name}
              className={name === category ? 'chip chip--active' : 'chip'}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="search-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or symbol…"
          />
          {/* Спиннер у инпута зажигается сразу с началом дебаунса */}
          {isBusy ? <span className="spinner" role="status" aria-label="Updating" /> : null}
        </div>
      </section>

      <SelectedPanel selectedIds={selectedIds} onToggle={onToggle} />

      <section className="panel">
        {assetsQuery.isError ? (
          <p className="error">Failed to load assets. Is the API running?</p>
        ) : assetsQuery.isLoading ? (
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
            <div className={isBusy ? 'progress progress--on' : 'progress'} aria-hidden="true">
              <span className="progress-bar" />
            </div>
            <p className="muted">
              {visibleAssets.length} assets
              {visibleAssets.length > MAX_RENDERED ? ` (showing ${MAX_RENDERED})` : ''}
            </p>
            <ul className={isBusy ? 'list list--updating' : 'list'}>
              {visibleAssets.slice(0, MAX_RENDERED).map((asset) => (
                <CryptoCard key={asset.id} asset={asset} isSelected={false} onToggle={onToggle} />
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}

// Панель выбранного: живые цены живут в самих карточках; сюда каждая карточка
// сообщает свою цену, из них считается сумма портфеля (derived, не хранится).
function SelectedPanel({
  selectedIds,
  onToggle,
}: {
  selectedIds: string[]
  onToggle: (asset: CryptoAsset) => void
}) {
  // Сумма портфеля — производное от тех же кэшированных запросов ['asset', id]
  // (тот же ключ, что и в карточках → RQ дедуплицирует сетевые запросы).
  const results = useQueries({
    queries: selectedIds.map((id) => ({
      queryKey: ['asset', id],
      queryFn: () => fetchAssetById(id),
      refetchInterval: LIVE_POLL_MS,
    })),
  })

  if (selectedIds.length === 0) return null

  const total = results.reduce((sum, result) => sum + (result.data?.price ?? 0), 0)

  return (
    <section className="panel selected">
      <div className="selected-header">
        <h2>Selected ({selectedIds.length})</h2>
        <span className="total">Total: {formatPrice(total)}</span>
      </div>
      <ul className="list">
        {selectedIds.map((id) => (
          <LiveCryptoCard key={id} id={id} onToggle={onToggle} />
        ))}
      </ul>
    </section>
  )
}
