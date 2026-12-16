import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, useLocation, useNavigate } from 'react-router-dom'
import App from './App'
import { api } from './services/api'
import './tailwind.css'

function Connected() {
  const location = useLocation(),
    navigate = useNavigate()
  return (
    <App api={api} page={location.pathname.slice(1) || 'dashboard'} go={(p) => navigate('/' + p)} />
  )
}
createRoot(document.getElementById('root')).render(
  <HashRouter>
    <Connected />
  </HashRouter>,
)
