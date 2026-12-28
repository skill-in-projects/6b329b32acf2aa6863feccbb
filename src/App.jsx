import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Documents from './pages/Documents.jsx'
import Runs from './pages/Runs.jsx'
import VendorPanel from './pages/VendorPanel.jsx'
import FailureLab from './pages/FailureLab.jsx'
import Resting from './pages/Resting.jsx'
import './styles.css'

export default function App() {
  const [resting, setResting] = useState(false)

  useEffect(() => {
    const showResting = () => setResting(true)
    window.addEventListener('app-resting', showResting)
    return () => window.removeEventListener('app-resting', showResting)
  }, [])

  if (resting) return <Resting />

  return (
    <HashRouter>
      <header className="topbar">
        <span className="brand">Capture Sync Desk</span>
        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/documents">Documents</NavLink>
          <NavLink to="/runs">Runs</NavLink>
          <NavLink to="/vendor">Vendor panel</NavLink>
          <NavLink to="/lab">Failure Lab</NavLink>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/runs" element={<Runs />} />
        <Route path="/vendor" element={<VendorPanel />} />
        <Route path="/lab" element={<FailureLab />} />
      </Routes>
    </HashRouter>
  )
}
