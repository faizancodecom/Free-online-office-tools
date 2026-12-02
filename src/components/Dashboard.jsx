import { useRef, useState } from 'react'
import { ArrowRight, Search, Clock3, FilePlus2, Hand } from 'lucide-react'
import OfficeIcon from './OfficeIcon.jsx'
import { APPS, TEMPLATES } from '../data/templates.js'
import { formatDate } from '../utils/storage.js'

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'word', label: 'Word' },
  { key: 'excel', label: 'Excel' },
  { key: 'powerpoint', label: 'PowerPoint' },
]

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard({
  docs,
  searchQuery,
  setSearchQuery,
  onOpenBlank,
  onOpenTemplate,
  onOpenDoc,
}) {
  const [category, setCategory] = useState('all')
  const templatesRef = useRef(null)
  const query = searchQuery.trim().toLowerCase()

  const templates = TEMPLATES.filter((template) => {
    const matchesType = category === 'all' || template.type === category
    const matchesQuery =
      !query ||
      template.name.toLowerCase().includes(query) ||
      template.category.toLowerCase().includes(query) ||
      template.description.toLowerCase().includes(query)
    return matchesType && matchesQuery
  })

  const recent = Object.values(docs).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 6)

  return (
    <div className="dashboard">
      <div className="dashboard__inner">
        <header className="dashboard__hero">
          <div>
            <h1>
              {greeting()}, Faizan <Hand size={26} className="wave" aria-hidden="true" />
            </h1>
            <p>Everything you need to create, edit and share — all in one place.</p>
          </div>
        </header>

        <section className="dash-section">
          <div className="dash-section__head">
            <h2>Create a new</h2>
            <button className="text-link" onClick={() => templatesRef.current?.scrollIntoView({ behavior: 'smooth' })}>
              Explore all templates <ArrowRight size={14} />
            </button>
          </div>
          <div className="create-grid">
            {['word', 'excel', 'powerpoint'].map((type) => (
              <button key={type} className="create-card" onClick={() => onOpenBlank(type)}>
                <div className="create-card__top">
                  <OfficeIcon type={type} size={44} />
                  <span className={`create-card__glow create-card__glow--${type}`} />
                </div>
                <strong>Blank {APPS[type].name} {type === 'excel' ? 'workbook' : type === 'word' ? 'document' : 'presentation'}</strong>
                <small>Start from scratch</small>
              </button>
            ))}
          </div>
        </section>

        <section className="dash-section" ref={templatesRef}>
          <div className="dash-section__head">
            <div>
              <h2>Featured templates</h2>
              <p className="dash-section__sub">Professionally designed, ready to make your own.</p>
            </div>
            <div className="dash-search">
              <Search size={16} />
              <input
                value={searchQuery}
                placeholder="Search templates"
                aria-label="Search templates"
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
          </div>
          <div className="filter-pills" role="group" aria-label="Filter templates">
            {CATEGORIES.map((item) => (
              <button
                key={item.key}
                className={category === item.key ? 'is-active' : ''}
                onClick={() => setCategory(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {templates.length > 0 ? (
            <div className="template-grid">
              {templates.map((template) => (
                <button
                  key={template.id}
                  className="template-card"
                  onClick={() => onOpenTemplate(template)}
                >
                  <div
                    className={`template-card__preview template-card__preview--${template.type}`}
                    style={{ '--tpl-accent': template.accent }}
                  >
                    <span className="template-card__accent" />
                    <OfficeIcon type={template.type} size={26} />
                    <span className="template-card__lines">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className="template-card__body">
                    <strong>{template.name}</strong>
                    <small>{template.category} · {APPS[template.type].name}</small>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <FilePlus2 size={28} />
              <h3>No templates found</h3>
              <p>Try a different search or category.</p>
            </div>
          )}
        </section>

        <section className="dash-section dash-section--recent">
          <div className="dash-section__head">
            <h2>Recent</h2>
            <span className="dash-section__meta"><Clock3 size={14} /> Your latest files</span>
          </div>
          {recent.length > 0 ? (
            <div className="recent-list">
              {recent.map((doc) => (
                <button key={doc.id} className="recent-row" onClick={() => onOpenDoc(doc.id)}>
                  <OfficeIcon type={doc.type} size={34} />
                  <span className="recent-row__info">
                    <strong>{doc.title}</strong>
                    <small>{APPS[doc.type].name} · Edited {formatDate(doc.updatedAt)}</small>
                  </span>
                  <ArrowRight size={17} className="recent-row__arrow" />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-state empty-state--recent">
              <Clock3 size={28} />
              <h3>No recent files yet</h3>
              <p>Create a blank document or start from a template to get going.</p>
              <button className="primary-btn" onClick={() => onOpenBlank('word')}>
                Create a document
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
