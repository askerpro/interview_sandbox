import { findCryptoAssets, findCryptoAssetById, findCryptoAssetsByIds } from './crypto.js'
import { CATEGORY_LIST } from './data.js'

export function registerRoutes(app) {
  app.get('/api/health', (_request, response) => {
    response.json({ ok: true })
  })

  app.get('/api/categories', (_request, response) => {
    response.json(CATEGORY_LIST)
  })

  // Батч свежих цен для выбранных активов: ?ids=a,b,c — один запрос на все.
  // Важно: регистрируем до '/api/crypto/:id', иначе ':id' перехватит 'batch'.
  app.get('/api/crypto/batch', async (request, response) => {
    const raw = typeof request.query.ids === 'string' ? request.query.ids : ''
    const ids = raw.split(',').map((id) => id.trim()).filter(Boolean)
    response.json(await findCryptoAssetsByIds(ids))
  })

  // Живой тик конкретного актива.
  app.get('/api/crypto/:id', async (request, response) => {
    const asset = await findCryptoAssetById(request.params.id)
    if (!asset) {
      response.status(404).json({ error: 'Not found' })
      return
    }
    response.json(asset)
  })

  // Список с опциональной серверной фильтрацией: ?category=&search=
  // Без параметров возвращает весь датасет (~6000).
  app.get('/api/crypto', async (request, response) => {
    const { category, search } = request.query
    const list = await findCryptoAssets({
      category: typeof category === 'string' ? category : undefined,
      search: typeof search === 'string' ? search : undefined,
    })
    response.json(list)
  })
}
