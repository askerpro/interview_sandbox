import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAssets, fetchCategories } from './api'
import { useAppDispatch, useAppSelector, toggleSelection } from './store'
import { CryptoCard, LiveCryptoCard, formatPrice } from './CryptoCard'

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
  const selectedIds = useAppSelector((state) => state.watchlist.selectedIds)

  // Состояние фильтра — локальное (client state). Список — server state в кэше RQ.
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)

  const onToggle = useCallback((id: string) => dispatch(toggleSelection(id)), [dispatch])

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
          {/* Рефетч при живом списке — компактный спиннер у инпута, список не сносим */}
          {assetsQuery.isFetching && !assetsQuery.isLoading ? (
            <span className="spinner" role="status" aria-label="Updating" />
          ) : null}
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
            <p className="muted">
              {visibleAssets.length} assets
              {visibleAssets.length > MAX_RENDERED ? ` (showing ${MAX_RENDERED})` : ''}
            </p>
            <ul className={assetsQuery.isFetching ? 'list list--updating' : 'list'}>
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
  onToggle: (id: string) => void
}) {
  const [prices, setPrices] = useState<Record<string, number>>({})

  const onPriceChange = useCallback((id: string, price: number) => {
    setPrices((prev) => (prev[id] === price ? prev : { ...prev, [id]: price }))
  }, [])

  if (selectedIds.length === 0) return null

  const total = selectedIds.reduce((sum, id) => sum + (prices[id] ?? 0), 0)

  return (
    <section className="panel selected">
      <div className="selected-header">
        <h2>Selected ({selectedIds.length})</h2>
        <span className="total">Total: {formatPrice(total)}</span>
      </div>
      <ul className="list">
        {selectedIds.map((id) => (
          <LiveCryptoCard key={id} id={id} onToggle={onToggle} onPriceChange={onPriceChange} />
        ))}
      </ul>
    </section>
  )
}
