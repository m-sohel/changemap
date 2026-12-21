import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { Network } from 'lucide-react'
import { MapsPage } from './features/maps/MapsPage'
import { Workspace } from './features/maps/Workspace'

export default function App() {
  return (
    <BrowserRouter>
      <header className="app-header">
        <Link to="/" className="brand" aria-label="ChangeMap home">
          <span className="brand-icon">
            <Network size={22} strokeWidth={2.5} />
          </span>
          <span>
            Change<span className="brand-accent">Map</span>
          </span>
        </Link>
        <span className="header-divider" />
        <Link to="/" className="header-nav">
          Architecture maps
        </Link>
        <span className="header-label">Dependency & impact analysis</span>
      </header>
      <Routes>
        <Route path="/" element={<MapsPage />} />
        <Route path="/maps/:mapId" element={<Workspace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
