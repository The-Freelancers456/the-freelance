import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { AdminPage } from './admin/AdminPage'
import { wakeBackend } from './lib/api'
import './index.css'

wakeBackend()

const isAdmin = window.location.pathname.replace(/\/$/, '') === '/admin'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isAdmin ? <AdminPage /> : <App />}
  </React.StrictMode>,
)
