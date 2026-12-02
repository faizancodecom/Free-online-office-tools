import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Link2, LockKeyhole, X } from 'lucide-react'
import SideRail from './components/SideRail.jsx'
import TabBar from './components/TabBar.jsx'
import Dashboard from './components/Dashboard.jsx'
import WordEditor from './components/WordEditor.jsx'
import ExcelEditor from './components/ExcelEditor.jsx'
import PowerPointEditor from './components/PowerPointEditor.jsx'
import { APPS, NEW_LABELS, createDefaultData } from './data/templates.js'
import { clone, loadState, saveState, uid } from './utils/storage.js'

function initialState() {
  const saved = loadState()
  if (saved) return saved
  const tabId = uid('tab')
  return {
    tabs: [{ id: tabId, type: 'dashboard', title: 'Home' }],
    docs: {},
    activeTabId: tabId,
  }
}

function ShareDialog({ doc, onClose, onToast }) {
  const [copied, setCopied] = useState(false)
  const [permission, setPermission] = useState('Anyone with the link can edit')
  const link = `${window.location.origin}${window.location.pathname}#/file/${doc?.id || ''}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      onToast?.('Link copied to clipboard')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      onToast?.('Copy the link from the field above')
    }
  }

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div className="share-dialog" role="dialog" aria-modal="true" aria-label="Share file" onMouseDown={(event) => event.stopPropagation()}>
        <div className="share-dialog__header">
          <h2>Share “{doc?.title || 'file'}”</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        </div>
        <div className="share-dialog__body">
          <label className="share-dialog__label">Link settings</label>
          <div className="share-dialog__permission">
            <Link2 size={18} />
            <select value={permission} onChange={(event) => setPermission(event.target.value)}>
              <option>Anyone with the link can edit</option>
              <option>Anyone with the link can view</option>
              <option>Restricted to people in your organization</option>
            </select>
          </div>
          <label className="share-dialog__label">Copy link</label>
          <div className="share-dialog__link">
            <input readOnly value={link} aria-label="File link" onFocus={(event) => event.target.select()} />
            <button className="primary-btn" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="share-dialog__note"><LockKeyhole size={14} /> This demo stores files locally in your browser. Sharing settings are for preview only.</p>
        </div>
        <div className="share-dialog__footer">
          <button className="office-btn office-btn--primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [state, setState] = useState(initialState)
  const [searchQuery, setSearchQuery] = useState('')
  const [toast, setToast] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)

  const { tabs, docs, activeTabId } = state
  const activeTab = tabs.find((tab) => tab.id === activeTabId) || tabs[0]
  const activeDoc = activeTab?.docId ? docs[activeTab.docId] : null

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message) => setToast({ id: uid('toast'), message }), [])

  const openDocument = useCallback((type, data, title) => {
    const docId = uid('doc')
    const tabId = uid('tab')
    setState((prev) => ({
      ...prev,
      docs: { ...prev.docs, [docId]: { id: docId, type, title, data: clone(data), updatedAt: Date.now() } },
      tabs: [...prev.tabs, { id: tabId, type, docId, title }],
      activeTabId: tabId,
    }))
  }, [])

  const openBlank = useCallback((type) => {
    const count = Object.values(state.docs).filter((doc) => doc.type === type).length + 1
    const title = `${NEW_LABELS[type]}${count}`
    openDocument(type, createDefaultData(type), title)
    notify(`New ${APPS[type].name} ${NEW_LABELS[type].toLowerCase()} created`)
  }, [state.docs, openDocument, notify])

  const openTemplate = useCallback((template) => {
    openDocument(template.type, template.data, template.name)
    notify(`Started from the “${template.name}” template`)
  }, [openDocument, notify])

  const openExistingDoc = useCallback((docId) => {
    setState((prev) => {
      const doc = prev.docs[docId]
      if (!doc) return prev
      const existing = prev.tabs.find((tab) => tab.docId === docId)
      if (existing) return { ...prev, activeTabId: existing.id }
      const tabId = uid('tab')
      return {
        ...prev,
        tabs: [...prev.tabs, { id: tabId, type: doc.type, docId, title: doc.title }],
        activeTabId: tabId,
      }
    })
  }, [])

  const newTab = useCallback(() => {
    setState((prev) => {
      const tabId = uid('tab')
      return {
        ...prev,
        tabs: [...prev.tabs, { id: tabId, type: 'dashboard', title: 'Home' }],
        activeTabId: tabId,
      }
    })
  }, [])

  const goHome = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) =>
        tab.id === prev.activeTabId ? { id: tab.id, type: 'dashboard', title: 'Home' } : tab,
      ),
    }))
    setSearchQuery('')
  }, [])

  const closeTab = useCallback((tabId) => {
    setState((prev) => {
      const index = prev.tabs.findIndex((tab) => tab.id === tabId)
      if (index === -1) return prev
      const tabs = prev.tabs.filter((tab) => tab.id !== tabId)
      if (tabs.length === 0) {
        const newId = uid('tab')
        return { ...prev, tabs: [{ id: newId, type: 'dashboard', title: 'Home' }], activeTabId: newId }
      }
      const activeTabId = prev.activeTabId === tabId
        ? tabs[Math.max(0, index - 1)].id
        : prev.activeTabId
      return { ...prev, tabs, activeTabId }
    })
  }, [])

  const updateDoc = useCallback((docId, data) => {
    setState((prev) => {
      const doc = prev.docs[docId]
      if (!doc) return prev
      return {
        ...prev,
        docs: { ...prev.docs, [docId]: { ...doc, data, updatedAt: Date.now() } },
        tabs: prev.tabs.map((tab) => (tab.docId === docId ? { ...tab, title: doc.title } : tab)),
      }
    })
  }, [])

  const renameDoc = useCallback((docId, title) => {
    setState((prev) => {
      const doc = prev.docs[docId]
      if (!doc) return prev
      return {
        ...prev,
        docs: { ...prev.docs, [docId]: { ...doc, title, updatedAt: Date.now() } },
        tabs: prev.tabs.map((tab) => (tab.docId === docId ? { ...tab, title } : tab)),
      }
    })
  }, [])

  useEffect(() => {
    const handleKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        notify('All changes saved automatically')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [notify])

  const editorProps = activeDoc
    ? {
        doc: activeDoc,
        onChange: (data) => updateDoc(activeDoc.id, data),
        onRename: renameDoc,
        onShare: () => setShareOpen(true),
        onGoHome: goHome,
        onNewBlank: openBlank,
        onToast: notify,
      }
    : {}

  return (
    <div className="app">
      <TabBar tabs={tabs} activeTabId={activeTab?.id} onSelect={(id) => setState((prev) => ({ ...prev, activeTabId: id }))} onClose={closeTab} onNew={newTab} />
      <div className="app__body">
        <SideRail
          activeType={activeTab?.type === 'dashboard' ? 'home' : activeTab?.type}
          onHome={() => {
            const dashboard = tabs.find((tab) => tab.type === 'dashboard')
            if (dashboard) setState((prev) => ({ ...prev, activeTabId: dashboard.id }))
            else newTab()
          }}
          onLaunchApp={openBlank}
        />
        <main className="app__main">
          {!activeDoc || activeTab?.type === 'dashboard' ? (
            <Dashboard
              docs={docs}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onOpenBlank={openBlank}
              onOpenTemplate={openTemplate}
              onOpenDoc={openExistingDoc}
            />
          ) : activeTab.type === 'word' ? (
            <WordEditor key={activeTab.id} {...editorProps} />
          ) : activeTab.type === 'excel' ? (
            <ExcelEditor key={activeTab.id} {...editorProps} />
          ) : activeTab.type === 'powerpoint' ? (
            <PowerPointEditor key={activeTab.id} {...editorProps} />
          ) : (
            <Dashboard
              docs={docs}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onOpenBlank={openBlank}
              onOpenTemplate={openTemplate}
              onOpenDoc={openExistingDoc}
            />
          )}
        </main>
      </div>

      {shareOpen && activeDoc && (
        <ShareDialog doc={activeDoc} onClose={() => setShareOpen(false)} onToast={notify} />
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={16} /> {toast.message}
        </div>
      )}
    </div>
  )
}
