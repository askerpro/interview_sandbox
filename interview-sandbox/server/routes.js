import { findCryptoAssets, findCryptoAssetByName } from './crypto.js'

export function registerRoutes(app) {
  app.get('/api/crypto/:name', async (request, response) => {
    const name = request.params.name
    const asset = await findCryptoAssetByName(name)

    if (!asset) {
      response.status(404).json({ error: 'Not found' })
      return
    }

    response.json(asset)
  })

  app.get('/api/crypto', async (_request, response) => {
    response.json(await findCryptoAssets())
  })

  app.get('/api/health', (_request, response) => {
    response.json({ ok: true })
  })
}
