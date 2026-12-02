import { useEffect, useRef, useState } from 'react'
import {
  Bold, Italic, Underline, Strikethrough, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  IndentIncrease, IndentDecrease, Undo2, Redo2,
  Scissors, Copy, Clipboard, Table2, Image as ImageIcon,
  Link2, CalendarDays, Minus, FileText, Printer, Download, Upload,
  Search, Ruler, ZoomIn, ZoomOut, Highlighter, Type,
  ChevronUp, ChevronDown, X,
} from 'lucide-react'
import EditorHeader from './EditorHeader.jsx'
import { Ribbon, RibbonGroup, ToolButton, ToolSelect, ToolDivider, RibbonDropdown, ColorPicker } from './Ribbon.jsx'

const FONT_SIZES = [
  { value: '1', label: '8' }, { value: '2', label: '10' }, { value: '3', label: '12' },
  { value: '4', label: '14' }, { value: '5', label: '18' }, { value: '6', label: '24' },
  { value: '7', label: '36' },
]
const FONTS = ['Aptos', 'Calibri', 'Arial', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New']
const TEXT_COLORS = [
  { value: '#000000', label: 'Black' }, { value: '#ffffff', label: 'White' },
  { value: '#c00000', label: 'Red' }, { value: '#0f6cbd', label: 'Blue' },
  { value: '#107c41', label: 'Green' }, { value: '#c43e1c', label: 'Orange' },
  { value: '#8764b8', label: 'Purple' }, { value: '#605e5c', label: 'Gray' },
]
const HIGHLIGHT_COLORS = [
  { value: '#fff2cc', label: 'Yellow' }, { value: '#dff6dd', label: 'Green' },
  { value: '#deecf9', label: 'Blue' }, { value: '#f4ddff', label: 'Purple' },
  { value: '#ffd9d9', label: 'Red' }, { value: '#ffffff', label: 'None' },
]

function buildTextMap(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const entries = []
  let node
  let offset = 0
  while ((node = walker.nextNode())) {
    entries.push({ node, start: offset, length: node.nodeValue.length })
    offset += node.nodeValue.length
  }
  return { text: entries.map((entry) => entry.node.nodeValue).join(''), entries }
}

function locate(map, position) {
  const entry = map.entries.find((item) => position <= item.start + item.length)
  if (!entry) return null
  return { node: entry.node, offset: Math.max(0, Math.min(entry.length, position - entry.start)) }
}

function selectText(root, start, end) {
  const map = buildTextMap(root)
  const from = locate(map, start)
  const to = locate(map, end)
  if (!from || !to) return false
  const range = document.createRange()
  range.setStart(from.node, from.offset)
  range.setEnd(to.node, to.offset)
  root.focus()
  const selection = window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  return true
}

function findMatches(text, query) {
  const result = []
  if (!query) return result
  const haystack = text.toLowerCase()
  const needle = query.toLowerCase()
  let index = haystack.indexOf(needle)
  while (index !== -1) {
    result.push({ start: index, end: index + needle.length })
    index = haystack.indexOf(needle, index + needle.length)
  }
  return result
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
))

export default function WordEditor({ doc, onChange, onRename, onShare, onGoHome, onNewBlank, onToast }) {
  const editorRef = useRef(null)
  const imageInputRef = useRef(null)
  const [wordCount, setWordCount] = useState(0)
  const [zoom, setZoom] = useState(100)
  const [margins, setMargins] = useState('normal')
  const [showRuler, setShowRuler] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const [format, setFormat] = useState({ font: 'Aptos', size: '3', bold: false, italic: false, underline: false, color: '#000000' })
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [replaceQuery, setReplaceQuery] = useState('')
  const [findMatchesList, setFindMatchesList] = useState([])
  const [matchIndex, setMatchIndex] = useState(-1)

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = doc.data.html || ''
    updateCount()
    // Only re-seed the editor when a different document is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id])

  useEffect(() => {
    const syncFormat = () => {
      const root = editorRef.current
      const selection = window.getSelection()
      if (!root || !selection?.rangeCount || !root.contains(selection.anchorNode)) return
      const value = (command) => {
        try { return String(document.queryCommandValue(command) || '') } catch { return '' }
      }
      const active = (command) => {
        try { return document.queryCommandState(command) } catch { return false }
      }
      const ptToLevel = { 8: '1', 10: '2', 12: '3', 14: '4', 18: '5', 24: '6', 36: '7' }
      const rawSize = value('fontSize')
      const size = ptToLevel[rawSize] || (['1', '2', '3', '4', '5', '6', '7'].includes(rawSize) ? rawSize : '3')
      const font = value('fontName').replace(/^['"]|['"]$/g, '')
      setFormat({
        font: FONTS.includes(font) ? font : 'Aptos',
        size,
        bold: active('bold'),
        italic: active('italic'),
        underline: active('underline'),
        color: /^#[0-9a-f]{6}$/i.test(value('foreColor')) ? value('foreColor') : '#000000',
      })
    }
    document.addEventListener('selectionchange', syncFormat)
    return () => document.removeEventListener('selectionchange', syncFormat)
  }, [])

  useEffect(() => {
    setMatchIndex(-1)
    setFindMatchesList([])
  }, [findQuery])

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  const updateCount = () => {
    const text = editorRef.current?.innerText || ''
    setWordCount(text.trim() ? text.trim().split(/\s+/).length : 0)
  }

  const commit = () => {
    if (!editorRef.current) return
    onChange({ ...doc.data, html: editorRef.current.innerHTML })
    updateCount()
  }

  const exec = (command, value = null) => {
    editorRef.current?.focus()
    document.execCommand(command, false, value)
    commit()
  }

  const insertHtml = (html) => exec('insertHTML', html)

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) exec('insertText', text)
      else onToast?.('Clipboard is empty')
    } catch {
      onToast?.('Allow clipboard access, or use Ctrl+V to paste')
    }
  }

  const readAloud = () => {
    if (!('speechSynthesis' in window)) {
      onToast?.('Read aloud is not supported in this browser')
      return
    }
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const text = editorRef.current?.innerText?.trim()
    if (!text) {
      onToast?.('Nothing to read yet')
      return
    }
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  const runFind = (direction = 1) => {
    const root = editorRef.current
    if (!root || !findQuery.trim()) return
    const matches = findMatches(buildTextMap(root).text, findQuery)
    if (!matches.length) {
      setFindMatchesList([])
      setMatchIndex(-1)
      onToast?.('No matches found')
      return
    }
    const next = direction === 0 || matchIndex < 0
      ? 0
      : (matchIndex + direction + matches.length) % matches.length
    setFindMatchesList(matches)
    setMatchIndex(next)
    selectText(root, matches[next].start, matches[next].end)
  }

  const replaceCurrent = () => {
    const selection = window.getSelection()
    if (matchIndex < 0 || !findMatchesList[matchIndex] || selection?.toString().toLowerCase() !== findQuery.toLowerCase()) {
      runFind(0)
      return
    }
    document.execCommand('insertText', false, replaceQuery)
    commit()
    setMatchIndex(-1)
  }

  const replaceAll = () => {
    const root = editorRef.current
    if (!root || !findQuery.trim()) return
    const matches = findMatches(buildTextMap(root).text, findQuery)
    if (!matches.length) {
      onToast?.('No matches found')
      return
    }
    for (let index = matches.length - 1; index >= 0; index -= 1) {
      const match = matches[index]
      if (selectText(root, match.start, match.end)) document.execCommand('insertText', false, replaceQuery)
    }
    commit()
    setMatchIndex(-1)
    onToast?.(`Replaced ${matches.length} match${matches.length > 1 ? 'es' : ''}`)
  }

  const insertTable = () => {
    const rows = Math.min(20, Math.max(1, Number(window.prompt('Number of rows', '3')) || 3))
    const cols = Math.min(10, Math.max(1, Number(window.prompt('Number of columns', '3')) || 3))
    let html = '<table class="doc-table"><tbody>'
    for (let r = 0; r < rows; r += 1) {
      html += '<tr>'
      for (let c = 0; c < cols; c += 1) html += '<td>&nbsp;</td>'
      html += '</tr>'
    }
    insertHtml(`${html}</tbody></table><p><br/></p>`)
  }

  const download = (format) => {
    const text = editorRef.current?.innerText || ''
    const content = format === 'txt'
      ? text
      : `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(doc.title)}</title><style>body{font-family:Calibri,Arial,sans-serif;max-width:720px;margin:48px auto;line-height:1.6;color:#201f1e}h1{color:#185abd}</style></head><body>${editorRef.current?.innerHTML || ''}</body></html>`
    const blob = new Blob([content], { type: format === 'txt' ? 'text/plain' : 'text/html' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${doc.title || 'Document'}.${format}`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    onToast?.(`Downloaded as .${format}`)
  }

  const handleImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const selection = window.getSelection()
    const savedRange = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null
    const reader = new FileReader()
    reader.onload = () => {
      editorRef.current?.focus()
      if (savedRange && editorRef.current?.contains(savedRange.commonAncestorContainer)) {
        const nextSelection = window.getSelection()
        nextSelection.removeAllRanges()
        nextSelection.addRange(savedRange)
      }
      insertHtml(`<img src="${reader.result}" alt="" style="max-width:100%" />`)
    }
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const fileTab = (
    <>
      <RibbonGroup label="File">
        <ToolButton icon={FileText} label="New" variant="large" onClick={() => onNewBlank?.('word')} />
        <ToolButton icon={Printer} label="Print" variant="large" onClick={() => window.print()} />
        <ToolButton icon={Upload} label="Picture" variant="large" onClick={() => imageInputRef.current?.click()} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Save as">
        <ToolButton icon={Download} label="HTML" variant="large" onClick={() => download('html')} />
        <ToolButton icon={Download} label="Text" variant="large" onClick={() => download('txt')} />
      </RibbonGroup>
      <ToolDivider />
      <div className="file-tab-note">
        <strong>{doc.title}</strong>
        <span>Changes are saved automatically in this browser.</span>
      </div>
    </>
  )

  const homeTab = (
    <>
      <RibbonGroup label="Clipboard">
        <ToolButton icon={Clipboard} label="Paste" variant="large" onClick={pasteFromClipboard} />
        <ToolButton icon={Scissors} label="Cut" onClick={() => exec('cut')} />
        <ToolButton icon={Copy} label="Copy" onClick={() => exec('copy')} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Font">
        <div className="tool-stack">
          <ToolSelect value={format.font} onChange={(value) => exec('fontName', value)} options={FONTS.map((f) => ({ value: f, label: f }))} width={128} title="Font" />
          <div className="tool-row">
            <ToolSelect value={format.size} onChange={(value) => exec('fontSize', value)} options={FONT_SIZES} width={62} title="Font size" />
            <ToolButton icon={Bold} label="Bold" active={format.bold} onClick={() => exec('bold')} />
            <ToolButton icon={Italic} label="Italic" active={format.italic} onClick={() => exec('italic')} />
            <ToolButton icon={Underline} label="Underline" active={format.underline} onClick={() => exec('underline')} />
            <ToolButton icon={Strikethrough} label="Strikethrough" onClick={() => exec('strikeThrough')} />
          </div>
          <div className="tool-row">
            <ColorPicker value={format.color} onChange={(value) => exec('foreColor', value)} colors={TEXT_COLORS} title="Font color" />
            <ColorPicker value="#fff2cc" onChange={(value) => exec('hiliteColor', value)} colors={HIGHLIGHT_COLORS} title="Text highlight color" />
            <ToolButton icon={Type} label="Clear formatting" title="Clear formatting" onClick={() => exec('removeFormat')} />
          </div>
        </div>
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Paragraph">
        <div className="tool-stack">
          <div className="tool-row">
            <ToolButton icon={List} label="Bullets" onClick={() => exec('insertUnorderedList')} />
            <ToolButton icon={ListOrdered} label="Numbering" onClick={() => exec('insertOrderedList')} />
            <ToolButton icon={IndentDecrease} label="Decrease indent" onClick={() => exec('outdent')} />
            <ToolButton icon={IndentIncrease} label="Increase indent" onClick={() => exec('indent')} />
          </div>
          <div className="tool-row">
            <ToolButton icon={AlignLeft} label="Align left" onClick={() => exec('justifyLeft')} />
            <ToolButton icon={AlignCenter} label="Center" onClick={() => exec('justifyCenter')} />
            <ToolButton icon={AlignRight} label="Align right" onClick={() => exec('justifyRight')} />
            <ToolButton icon={AlignJustify} label="Justify" onClick={() => exec('justifyFull')} />
          </div>
        </div>
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Styles">
        <RibbonDropdown
          label="Styles"
          items={[
            { label: 'Normal', onClick: () => exec('formatBlock', 'p') },
            { label: 'Title', onClick: () => exec('formatBlock', 'h1') },
            { label: 'Heading 1', onClick: () => exec('formatBlock', 'h1') },
            { label: 'Heading 2', onClick: () => exec('formatBlock', 'h2') },
            { label: 'Heading 3', onClick: () => exec('formatBlock', 'h3') },
            { label: 'Quote', onClick: () => exec('formatBlock', 'blockquote') },
          ]}
        />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Editing">
        <ToolButton icon={Search} label="Find & Replace" active={findOpen} onClick={() => setFindOpen((open) => !open)} />
        <ToolButton icon={Undo2} label="Undo" onClick={() => exec('undo')} />
        <ToolButton icon={Redo2} label="Redo" onClick={() => exec('redo')} />
      </RibbonGroup>
    </>
  )

  const insertTab = (
    <>
      <RibbonGroup label="Tables">
        <ToolButton icon={Table2} label="Table" variant="large" onClick={insertTable} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Illustrations">
        <ToolButton icon={ImageIcon} label="Pictures" variant="large" onClick={() => imageInputRef.current?.click()} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Links">
        <ToolButton icon={Link2} label="Link" variant="large" onClick={() => {
          const raw = window.prompt('Enter a URL', 'https://')
          if (!raw) return
          try {
            const parsed = new URL(raw, window.location.origin)
            if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) throw new Error('Unsupported protocol')
            exec('createLink', parsed.href)
          } catch {
            onToast?.('Use an http://, https:// or mailto: link')
          }
        }} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Text">
        <ToolButton icon={CalendarDays} label="Date & time" variant="large" onClick={() => exec('insertText', new Date().toLocaleDateString())} />
        <ToolButton icon={Highlighter} label="Horizontal line" variant="large" onClick={() => insertHtml('<hr/><p><br/></p>')} />
        <ToolButton icon={FileText} label="Page break" variant="large" onClick={() => insertHtml('<div style="page-break-after:always"></div>')} />
      </RibbonGroup>
    </>
  )

  const layoutTab = (
    <>
      <RibbonGroup label="Page setup">
        <RibbonDropdown
          label="Margins"
          icon={FileText}
          items={[
            { label: 'Normal', onClick: () => setMargins('normal') },
            { label: 'Narrow', onClick: () => setMargins('narrow') },
            { label: 'Wide', onClick: () => setMargins('wide') },
          ]}
        />
        <ToolButton icon={Ruler} label="Ruler" variant="large" onClick={() => setShowRuler((value) => !value)} active={showRuler} />
      </RibbonGroup>
    </>
  )

  const reviewTab = (
    <>
      <RibbonGroup label="Proofing">
        <ToolButton icon={Search} label={speaking ? 'Stop reading' : 'Read aloud'} variant="large" active={speaking} onClick={readAloud} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Word count">
        <div className="file-tab-note"><strong>{wordCount} words</strong><span>{editorRef.current?.innerText?.length || 0} characters</span></div>
      </RibbonGroup>
    </>
  )

  const viewTab = (
    <>
      <RibbonGroup label="Zoom">
        <ToolButton icon={ZoomOut} label="Zoom out" variant="large" onClick={() => setZoom((z) => Math.max(50, z - 10))} />
        <ToolButton icon={ZoomIn} label="Zoom in" variant="large" onClick={() => setZoom((z) => Math.min(200, z + 10))} />
        <ToolButton label="100%" variant="large" onClick={() => setZoom(100)} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Show">
        <ToolButton icon={Ruler} label="Ruler" variant="large" onClick={() => setShowRuler((value) => !value)} active={showRuler} />
      </RibbonGroup>
    </>
  )

  const tabs = [
    { label: 'File', content: fileTab },
    { label: 'Home', content: homeTab },
    { label: 'Insert', content: insertTab },
    { label: 'Layout', content: layoutTab },
    { label: 'Review', content: reviewTab },
    { label: 'View', content: viewTab },
  ]

  return (
    <div className="editor word-editor">
      <EditorHeader doc={doc} type="word" onRename={onRename} onShare={onShare} onGoHome={onGoHome} />
      <Ribbon tabs={tabs} />
      {findOpen && (
        <div className="find-bar">
          <Search size={15} />
          <input
            value={findQuery}
            placeholder="Find"
            aria-label="Find text"
            autoFocus
            onChange={(event) => setFindQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); runFind(event.shiftKey ? -1 : 1) }
              if (event.key === 'Escape') setFindOpen(false)
            }}
          />
          <span className="find-bar__count">
            {findMatchesList.length ? `${matchIndex + 1} of ${findMatchesList.length}` : 'No matches'}
          </span>
          <button title="Previous match" onClick={() => runFind(-1)}><ChevronUp size={15} /></button>
          <button title="Next match" onClick={() => runFind(1)}><ChevronDown size={15} /></button>
          <span className="find-bar__divider" />
          <input
            value={replaceQuery}
            placeholder="Replace with"
            aria-label="Replace with"
            onChange={(event) => setReplaceQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); replaceCurrent() } }}
          />
          <button className="find-bar__text" onClick={replaceCurrent}>Replace</button>
          <button className="find-bar__text" onClick={replaceAll}>Replace all</button>
          <button title="Close find" onClick={() => setFindOpen(false)}><X size={15} /></button>
        </div>
      )}
      <div className="word-workspace">
        {showRuler && (
          <div className="word-ruler">
            <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span>
          </div>
        )}
        <div className={`word-page word-page--${margins}`} style={{ zoom: `${zoom}%` }}>
          <div
            ref={editorRef}
            className="word-page__editor"
            contentEditable
            suppressContentEditableWarning
            spellCheck
            role="textbox"
            aria-multiline="true"
            aria-label="Document content"
            onInput={commit}
            onBlur={commit}
          />
        </div>
      </div>
      <div className="word-status">
        <span>Page 1 of 1</span>
        <span>{wordCount} words</span>
        <span className="word-status__spacer" />
        <Minus size={13} />
        <input
          type="range"
          min="50"
          max="200"
          value={zoom}
          aria-label="Zoom"
          onChange={(event) => setZoom(Number(event.target.value))}
        />
        <span>{zoom}%</span>
      </div>
      <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImage} />
    </div>
  )
}
