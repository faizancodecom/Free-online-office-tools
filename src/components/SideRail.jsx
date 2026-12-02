import { Home } from 'lucide-react'
import OfficeIcon from './OfficeIcon.jsx'
import { APPS } from '../data/templates.js'

export default function SideRail({ activeType, onHome, onLaunchApp }) {
  return (
    <nav className="side-rail" aria-label="Office apps">
      <button
        className={`side-rail__item ${activeType === 'home' ? 'is-active' : ''}`}
        title="Office home"
        onClick={onHome}
      >
        <Home size={21} strokeWidth={1.8} />
        <span>Home</span>
      </button>
      <div className="side-rail__divider" />
      {['word', 'excel', 'powerpoint'].map((type) => (
        <button
          key={type}
          className={`side-rail__item ${activeType === type ? 'is-active' : ''}`}
          title={`New ${APPS[type].name} document`}
          onClick={() => onLaunchApp(type)}
        >
          <OfficeIcon type={type} size={26} />
          <span>{APPS[type].name}</span>
        </button>
      ))}
    </nav>
  )
}
