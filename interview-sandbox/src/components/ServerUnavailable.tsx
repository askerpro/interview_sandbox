export function ServerUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <section className="panel">
      <h2>Сервер недоступен</h2>
      <p>
        Не получилось выполнить инициализирующий запрос. Проверь, что бэкенд запущен, и
        открой Network/Console — там будет причина (например, CORS).
      </p>
      <button onClick={onRetry}>Повторить попытку</button>
    </section>
  )
}
