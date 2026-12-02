import { APPS } from '../data/templates.js'

export default function OfficeIcon({ type, size = 28, className = '' }) {
  const app = APPS[type]
  if (!app) return null
  return (
    <span
      className={`office-icon office-icon--${type} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.52 }}
      title={app.fullName}
      aria-label={app.fullName}
    >
      <span className="office-icon__letter">{app.letter}</span>
    </span>
  )
}
