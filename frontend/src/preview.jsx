// File-only build. Browser storage with optional public profile lookups.
import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { localApi } from './services/preview'
function Offline() {
  const read = () => window.location.hash.slice(1) || (document.body.dataset.start || 'dashboard')
  const [page, setPage] = useState(read)
  useEffect(() => {
    const change = () => setPage(read())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return (
    <App
      api={localApi}
      page={page}
      go={(p) => {
        window.location.hash = p
      }}
      offline
    />
  )
}
createRoot(document.getElementById('root')).render(<Offline />)
