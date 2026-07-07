import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { CryptoListView } from './CryptoListView'
import { store } from './store'
import './style.css'

const rootElement = document.getElementById('app')

if (!rootElement) {
  throw new Error('Root element #app was not found')
}

const queryClient = new QueryClient()

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <CryptoListView />
      </QueryClientProvider>
    </Provider>
  </React.StrictMode>,
)
