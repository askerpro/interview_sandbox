Вот компактный вариант на 12 вопросов, чтобы закрыть все основные блоки senior frontend-собеседования.

1. Расскажи, как браузер выполняет JavaScript и отрисовывает страницу.
   Что такое event loop, microtasks/macrotasks, render tree, layout, paint и composite? Где здесь могут возникать performance-проблемы?

2. Как бы ты искала и исправляла проблему: страница долго загружается и плохо реагирует на клики?
   Ожидается разговор про LCP/CLS/INP, bundle size, профилирование, тяжёлый JS, изображения, ререндеры, layout thrashing.

3. Объясни, как React решает, что компонент нужно перерендерить.
   Что такое reconciliation, key, memoization, useMemo, useCallback, React.memo? Когда мемоизация вредна?

4. Какие типичные ошибки бывают с useEffect?
   Dependency array, race condition, лишние запросы, cleanup, AbortController, отличие useEffect от useLayoutEffect.

5. Как бы ты спроектировала сложную форму или редактор на React?
   Где хранить состояние, как валидировать, как сделать undo/redo, autosave, dirty state, optimistic update, обработку ошибок.

6. Когда нужен глобальный стор, а когда достаточно локального состояния?
   Отличие client state от server state, Redux/Zustand/MobX, React Query/RTK Query, кэш, инвалидирование, дублирование данных.

7. Как ты проектируешь архитектуру большого frontend-приложения?
   Структура по фичам или слоям, границы модулей, shared/ui, бизнес-логика, API-клиент, feature flags, миграции.

8. Как бы ты типизировала сложные данные в TypeScript?
   Generics, constraints, union/intersection, discriminated union, unknown vs any, utility types, типизация API и форм.

9. Как сделать компонент переиспользуемым, но не переусложнённым?
   Props API, композиция, controlled/uncontrolled режимы, accessibility, стилизация, ограничения дизайн-системы.

10. Как ты обеспечиваешь качество frontend-кода?
    Unit/integration/e2e тесты, что тестировать и что не тестировать, flaky tests, code review, линтеры, CI.

11. Какие security-риски есть на фронтенде?
    XSS, CSRF, хранение токенов, dangerouslySetInnerHTML, CSP, пользовательский HTML, утечки данных в логах.

12. Расскажи про сложное техническое решение, которое ты принимала как senior.
    Какие были trade-off’ы, как объясняла решение команде/бизнесу, что пошло не так, как оценивала технический долг и результат.

Можно ещё добавить один практический вопрос в конце:

13. System design: спроектируй frontend для real-time dashboard / drag-and-drop редактора / маркетплейса с фильтрами.
    Тут можно проверить всё сразу: архитектуру, состояние, API, производительность, ошибки, тесты, доступность и масштабирование.