import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

export function Ribbon({ tabs, initial = 'Home' }) {
  const [active, setActive] = useState(() =>
    tabs.some((tab) => tab.label === initial) ? initial : tabs[0]?.label,
  )
  const activeTab = tabs.find((tab) => tab.label === active) || tabs[0]

  return (
    <div className="ribbon">
      <div className="ribbon__tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            role="tab"
            aria-selected={active === tab.label}
            className={`ribbon__tab ${active === tab.label ? 'is-active' : ''}`}
            onClick={() => setActive(tab.label)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="ribbon__body" role="tabpanel">
        {activeTab?.content || <RibbonGroup label="Tools" />}
      </div>
    </div>
  )
}

export function RibbonGroup({ label, children, className = '' }) {
  return (
    <div className={`ribbon-group ${className}`}>
      <div className="ribbon-group__content">{children}</div>
      <div className="ribbon-group__label">{label}</div>
    </div>
  )
}

export function ToolButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  disabled = false,
  title,
  keepFocus = true,
  variant = 'icon',
  color,
  children,
}) {
  return (
    <button
      type="button"
      className={`tool-btn tool-btn--${variant} ${active ? 'is-active' : ''}`}
      title={title || label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={keepFocus ? (event) => event.preventDefault() : undefined}
      onClick={onClick}
    >
      {Icon && <Icon size={variant === 'large' ? 22 : 17} strokeWidth={1.8} />}
      {color && <span className="tool-btn__color" style={{ background: color }} />}
      {children}
      {variant === 'large' && label && <span className="tool-btn__label">{label}</span>}
    </button>
  )
}

export function ToolSelect({ value, onChange, options, width = 100, title, keepFocus = true }) {
  return (
    <select
      className="tool-select"
      value={value}
      title={title}
      style={{ width }}
      onMouseDown={keepFocus ? (event) => event.stopPropagation() : undefined}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export function ToolDivider() {
  return <span className="tool-divider" aria-hidden="true" />
}

export function RibbonNote({ children }) {
  return <div className="ribbon-note">{children}</div>
}

export function RibbonDropdown({ label, icon: Icon, items, align = 'left' }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="ribbon-dropdown">
      <button
        type="button"
        className="tool-btn tool-btn--large"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((value) => !value)}
      >
        {Icon && <Icon size={22} strokeWidth={1.8} />}
        <span className="tool-btn__label">
          {label} <ChevronDown size={12} />
        </span>
      </button>
      {open && (
        <>
          <div className="dropdown-scrim" onClick={() => setOpen(false)} />
          <div className={`ribbon-dropdown__menu ribbon-dropdown__menu--${align}`}>
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  item.onClick?.()
                  setOpen(false)
                }}
              >
                {item.icon && <item.icon size={16} />}
                <span>{item.label}</span>
                {item.hint && <small>{item.hint}</small>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function ColorPicker({ value, onChange, colors, title }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="color-picker">
      <button
        type="button"
        className="tool-btn"
        title={title}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="tool-btn__color" style={{ background: value }} />
      </button>
      {open && (
        <>
          <div className="dropdown-scrim" onClick={() => setOpen(false)} />
          <div className="color-picker__menu">
            {colors.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.label}
                style={{ background: color.value }}
                className={value.toLowerCase() === color.value.toLowerCase() ? 'is-active' : ''}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(color.value)
                  setOpen(false)
                }}
              />
            ))}
            <label className="color-picker__custom" title="Custom color">
              <input
                type="color"
                value={value}
                onChange={(event) => onChange(event.target.value)}
              />
              <span>+</span>
            </label>
          </div>
        </>
      )}
    </div>
  )
}
