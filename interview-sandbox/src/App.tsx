import { useEffect, useState } from 'react'
import { checkHealth } from './api/cryptoApi'
import { ServerUnavailable } from './components/ServerUnavailable'
import { CryptoListView } from './components/CryptoListView'

type HealthStatus = 'loading' | 'success' | 'error'

export function App() {
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('loading')
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(true)

  // Один запрос на инициализацию — без автоматических повторов React Query,
  // поэтому при недоступном сервере (например, CORS) в консоли будет ровно
  // один упавший запрос. Повторная проверка — по кнопке в ServerUnavailable,
  // через ту же функцию, а не через пересборку эффекта.
  const runHealthCheck = () => {
    setHealthStatus('loading')
    checkHealth()
      .then(() => setHealthStatus('success'))
      .catch(() => setHealthStatus('error'))
  }

  useEffect(() => {
    runHealthCheck()
  }, [])

  return (
    <main className="container">
      <header className="panel">
        <div className="header-top">
          <h1>Crypto Tracker</h1>
          <button
            className="header-toggle"
            onClick={() => setIsOverviewExpanded((prev) => !prev)}
          >
            {isOverviewExpanded ? 'Hide details' : 'Show details'}
          </button>
        </div>
        {isOverviewExpanded ? (
          <ul className="overview">
            <li>
              <strong>Asset</strong> — карточка криптоактива: название, цена,
              категория. Поиск ищет активы по названию.
            </li>
            <li>
              <strong>Selected</strong> — подборка активов, добавленных кнопками
              «Add»/«Remove». Вкладка «Selected» показывает только их и общую
              стоимость портфеля.
            </li>
            <li>
              <strong>Auto refresh</strong> — периодически подтягивает
              актуальные рыночные цены с сервера, чтобы портфель не расходился
              с рынком.
            </li>
          </ul>
        ) : null}
      </header>

      {healthStatus === 'loading' ? <p>Проверяем соединение с сервером...</p> : null}
      {healthStatus === 'error' ? <ServerUnavailable onRetry={runHealthCheck} /> : null}
      {healthStatus === 'success' ? <CryptoListView /> : null}
    </main>
  )
}
