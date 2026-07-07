import { findCryptoAssets, findCryptoAssetById, findCryptoAssetsByIds } from './crypto.js'

export function registerRoutes(app) {
  app.get('/api/health', (_request, response) => {
    response.json({ ok: true })
  })

  // Батч свежих цен для выбранных активов: ?ids=a,b,c — один запрос на все.
  // Важно: регистрируем до '/api/crypto/:id', иначе ':id' перехватит 'batch'.
  app.get('/api/crypto/batch', async (request, response) => {
    const raw = typeof request.query.ids === 'string' ? request.query.ids : ''
    const ids = raw.split(',').map((id) => id.trim()).filter(Boolean)
    const items = await findCryptoAssetsByIds(ids)
    response.json({ items })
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

  // Список с опциональной серверной фильтрацией: ?search=
  // Без параметров возвращает весь датасет (~6000).
  app.get('/api/crypto', async (request, response) => {
    const { search, limit, offset } = request.query
    const result = await findCryptoAssets({
      search: typeof search === 'string' ? search : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    })
    response.json(result)
  })
}
