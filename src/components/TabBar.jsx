import { useRef } from 'react'
import { ChevronLeft, ChevronRight, Plus, X, Home } from 'lucide-react'
import OfficeIcon from './OfficeIcon.jsx'

export default function TabBar({ tabs, activeTabId, onSelect, onClose, onNew }) {
  const listRef = useRef(null)

  const scroll = (direction) => {
    listRef.current?.scrollBy({ left: direction * 240, behavior: 'smooth' })
  }

  return (
    <div className="tabbar">
      <button className="tabbar__scroll" title="Scroll left" onClick={() => scroll(-1)}>
        <ChevronLeft size={16} />
      </button>
      <div className="tabbar__list" ref={listRef}>
        {tabs.map((tab) => {
          const isDashboard = tab.type === 'dashboard'
          return (
            <div
              key={tab.id}
              className={`tab ${tab.id === activeTabId ? 'is-active' : ''}`}
              onClick={() => onSelect(tab.id)}
              role="tab"
              aria-selected={tab.id === activeTabId}
              title={isDashboard ? 'Office home' : tab.title}
            >
              <span className="tab__icon">
                {isDashboard ? <Home size={15} /> : <OfficeIcon type={tab.type} size={17} />}
              </span>
              <span className="tab__label">{isDashboard ? 'Home' : tab.title}</span>
              {tabs.length > 1 && (
                <button
                  className="tab__close"
                  title="Close tab"
                  onClick={(event) => {
                    event.stopPropagation()
                    onClose(tab.id)
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )
        })}
        <button className="tabbar__new" title="New tab" onClick={onNew}>
          <Plus size={16} />
        </button>
      </div>
      <button className="tabbar__scroll" title="Scroll right" onClick={() => scroll(1)}>
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
