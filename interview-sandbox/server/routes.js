import { findAssets, refreshPrices } from './assets.js'

export function registerRoutes(app) {
  app.get('/api/assets', async (request, response) => {
    const search = String(request.query.search ?? '')
    response.json(await findAssets(search))
  })

  app.post('/api/refresh', async (_request, response) => {
    await refreshPrices()
    response.json({ ok: true })
  })

  app.get('/api/health', (_request, response) => {
    response.json({ ok: true })
  })
}
