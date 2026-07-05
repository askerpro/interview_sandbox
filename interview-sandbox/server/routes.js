import { findCryptoAssets, findCryptoAssetById, refreshCryptoPrices } from './crypto.js'

export function registerRoutes(app) {
  app.get('/api/crypto/:id', async (request, response) => {
    const id = Number(request.params.id)
    const asset = await findCryptoAssetById(id)

    if (!asset) {
      response.status(404).json({ error: 'Not found' })
      return
    }

    response.json(asset)
  })

  app.get('/api/crypto', async (request, response) => {
    const search = String(request.query.search ?? '')
    response.json(await findCryptoAssets(search))
  })

  app.post('/api/refresh', async (_request, response) => {
    await refreshCryptoPrices()
    response.json({ ok: true })
  })

  app.get('/api/health', (_request, response) => {
    response.json({ ok: true })
  })
}
