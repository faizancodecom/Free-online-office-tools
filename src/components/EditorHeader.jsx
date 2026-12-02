import { ArrowLeft, Check, Cloud, Share2 } from 'lucide-react'
import OfficeIcon from './OfficeIcon.jsx'

export default function EditorHeader({ doc, type, onRename, onShare, onGoHome }) {
  return (
    <div className="editor-header">
      <button className="editor-header__back" title="Back to Office home" onClick={onGoHome}>
        <ArrowLeft size={19} />
      </button>
      <OfficeIcon type={type} size={28} />
      <input
        className="editor-header__title"
        value={doc.title}
        aria-label="File name"
        spellCheck={false}
        onChange={(event) => onRename(doc.id, event.target.value)}
      />
      <span className="editor-header__saved">
        <Cloud size={14} /> <Check size={12} /> Saved automatically
      </span>
      <div className="editor-header__actions">
        <button className="office-btn" onClick={onShare}>
          <Share2 size={16} /> Share
        </button>
        <span className="topbar__avatar topbar__avatar--sm" title="Faizan legend">
          F
        </span>
      </div>
    </div>
  )
}
