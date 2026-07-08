import { useEffect, useState } from 'react'

/**
 * Возвращает значение, «отстающее» на delayMs после последнего изменения.
 * Готовый инструмент для дебаунса ввода — подключай, где уместно.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}
