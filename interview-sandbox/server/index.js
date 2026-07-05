import express from 'express'
import cors from 'cors'
import { registerRoutes } from './routes.js'

const app = express()
const port = 3001

app.use(cors({ origin: `http://localhost:${port}` }))

app.disable('x-powered-by')
app.use(express.json())

registerRoutes(app)

app.listen(port, () => {
  console.log(`Crypto Tracker API listening on http://localhost:${port}`)
})
