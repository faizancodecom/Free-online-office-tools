import { useEffect, useRef, useState } from 'react'
import {
  Plus, Copy, Trash2, LayoutTemplate, Presentation, Play,
  ChevronLeft, ChevronRight, X, FileText, Printer, Download,
  Image as ImageIcon, Square, ZoomIn, ZoomOut,
  StickyNote, Sparkles, MoveLeft, MoveRight,
} from 'lucide-react'
import EditorHeader from './EditorHeader.jsx'
import { Ribbon, RibbonGroup, ToolButton, ToolSelect, ToolDivider, RibbonDropdown, ColorPicker } from './Ribbon.jsx'
import { createBlankSlide } from '../data/templates.js'
import { uid } from '../utils/storage.js'

const THEMES = [
  { name: 'Office', bg: '#ffffff', accent: '#0f6cbd' },
  { name: 'Ocean', bg: '#deecf9', accent: '#0f6cbd' },
  { name: 'Forest', bg: '#dff6dd', accent: '#107c41' },
  { name: 'Sunset', bg: '#f9e2d9', accent: '#c43e1c' },
  { name: 'Lavender', bg: '#ede7f6', accent: '#8764b8' },
  { name: 'Midnight', bg: '#202020', accent: '#ffffff' },
]
const LAYOUTS = [
  { value: 'title', label: 'Title slide' },
  { value: 'content', label: 'Title and content' },
  { value: 'section', label: 'Section header' },
  { value: 'blank', label: 'Blank' },
]
const TRANSITIONS = ['None', 'Fade', 'Push', 'Wipe', 'Zoom']

function SlideView({ slide, editable = false, onChange, className = '' }) {
  const set = (patch) => onChange?.(patch)
  const dark = slide.bg === '#202020' || slide.bg === '#0f6cbd' || slide.bg === '#107c41' || slide.bg === '#8764b8' || slide.bg === '#c43e1c' || slide.bg === '#038387'
  const textStyle = { color: slide.accent || (dark ? '#ffffff' : '#201f1e') }

  return (
    <div
      className={`ppt-canvas ppt-canvas--${slide.layout} ${slide.transition && slide.transition !== 'None' ? `ppt-canvas--transition-${slide.transition.toLowerCase()}` : ''} ${className}`}
      style={{ background: slide.bg, ...textStyle, backgroundImage: slide.bgImage ? `url(${slide.bgImage})` : undefined }}
    >
      {slide.layout !== 'blank' && (
        editable ? (
          <input
            className="ppt-canvas__title"
            style={{ fontSize: `${slide.titleSize || 5.4}cqw` }}
            value={slide.title}
            placeholder="Click to add title"
            aria-label="Slide title"
            onChange={(event) => set({ title: event.target.value })}
          />
        ) : (
          <div className="ppt-canvas__title" style={{ fontSize: `${slide.titleSize || 5.4}cqw` }}>{slide.title}</div>
        )
      )}
      {slide.layout !== 'blank' && (
        editable ? (
          <textarea
            className="ppt-canvas__body"
            style={{ fontSize: `${slide.bodySize || 2.6}cqw` }}
            value={slide.body}
            placeholder="Click to add text"
            aria-label="Slide body"
            onChange={(event) => set({ body: event.target.value })}
          />
        ) : (
          <div className="ppt-canvas__body" style={{ fontSize: `${slide.bodySize || 2.6}cqw`, whiteSpace: 'pre-wrap' }}>{slide.body}</div>
        )
      )}
      {slide.showAccent && <span className="ppt-canvas__shape" style={{ background: slide.accent }} />}
      {slide.layout === 'blank' && editable && (
        <div className="ppt-canvas__blank-hint">Blank layout — use Insert to add content</div>
      )}
    </div>
  )
}

export default function PowerPointEditor({ doc, onChange, onRename, onShare, onGoHome, onNewBlank, onToast }) {
  const slides = doc.data.slides
  const activeIndex = Math.min(doc.data.activeSlide || 0, slides.length - 1)
  const slide = slides[activeIndex]
  const [presenting, setPresenting] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [zoom, setZoom] = useState(100)
  const [previewNonce, setPreviewNonce] = useState(0)
  const imageInputRef = useRef(null)

  const patchSlide = (patch) => {
    onChange({
      ...doc.data,
      slides: slides.map((item, index) => (index === activeIndex ? { ...item, ...patch } : item)),
    })
  }

  const addSlide = (layout = 'content') => {
    const newSlide = { ...createBlankSlide(slides.length), layout }
    onChange({ ...doc.data, slides: [...slides, newSlide], activeSlide: slides.length })
  }

  const duplicateSlide = () => {
    const copy = { ...slide, id: uid('slide') }
    const next = [...slides]
    next.splice(activeIndex + 1, 0, copy)
    onChange({ ...doc.data, slides: next, activeSlide: activeIndex + 1 })
  }

  const deleteSlide = () => {
    if (slides.length === 1) {
      onToast?.('A presentation needs at least one slide')
      return
    }
    const next = slides.filter((_, index) => index !== activeIndex)
    onChange({ ...doc.data, slides: next, activeSlide: Math.max(0, activeIndex - 1) })
  }

  const moveSlide = (direction) => {
    const target = activeIndex + direction
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    ;[next[activeIndex], next[target]] = [next[target], next[activeIndex]]
    onChange({ ...doc.data, slides: next, activeSlide: target })
  }

  const applyTheme = (theme, all = false) => {
    onChange({
      ...doc.data,
      slides: slides.map((item, index) =>
        all || index === activeIndex ? { ...item, bg: theme.bg, accent: theme.accent } : item,
      ),
    })
  }

  const handleImage = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => patchSlide({ bgImage: reader.result })
    reader.readAsDataURL(file)
    event.target.value = ''
  }

  const downloadDeck = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${doc.title}</title><style>body{font-family:Aptos,Arial,sans-serif;margin:0;background:#f3f2f1}.slide{width:960px;height:540px;margin:24px auto;padding:48px;box-sizing:border-box;page-break-after:always}.slide h1{font-size:48px;margin:0 0 24px}.slide p{font-size:22px;white-space:pre-wrap;line-height:1.5}</style></head><body>${slides.map((item) => `<div class="slide" style="background:${item.bg};color:${item.accent}"><h1>${item.title}</h1><p>${item.body.replace(/\n/g, '<br/>')}</p></div>`).join('')}</body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${doc.title || 'Presentation'}.html`
    link.click()
    URL.revokeObjectURL(url)
    onToast?.('Presentation downloaded as .html')
  }

  useEffect(() => {
    if (!presenting) return
    const handleKey = (event) => {
      if (event.key === 'Escape') setPresenting(false)
      else if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault()
        onChange({ ...doc.data, activeSlide: Math.min(slides.length - 1, activeIndex + 1) })
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        onChange({ ...doc.data, activeSlide: Math.max(0, activeIndex - 1) })
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [presenting, activeIndex, slides.length, doc.data, onChange])

  const fileTab = (
    <>
      <RibbonGroup label="File">
        <ToolButton icon={FileText} label="New" variant="large" onClick={() => onNewBlank?.('powerpoint')} />
        <ToolButton icon={Printer} label="Print" variant="large" onClick={() => window.print()} />
        <ToolButton icon={Download} label="Download" variant="large" onClick={downloadDeck} />
      </RibbonGroup>
      <ToolDivider />
      <div className="file-tab-note"><strong>{doc.title}</strong><span>{slides.length} slides · Saved automatically</span></div>
    </>
  )

  const homeTab = (
    <>
      <RibbonGroup label="Slides">
        <ToolButton icon={Plus} label="New Slide" variant="large" onClick={() => addSlide('content')} />
        <RibbonDropdown
          label="Layout"
          icon={LayoutTemplate}
          items={LAYOUTS.map((layout) => ({ ...layout, onClick: () => patchSlide({ layout: layout.value }) }))}
        />
        <ToolButton icon={Copy} label="Duplicate" variant="large" onClick={duplicateSlide} />
        <ToolButton icon={Trash2} label="Delete" variant="large" onClick={deleteSlide} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Text">
        <div className="tool-stack">
          <div className="tool-row">
            <span className="tool-field-label">Title</span>
            <ToolSelect value={String(slide.titleSize || 5.4)} onChange={(value) => patchSlide({ titleSize: Number(value) })} options={[3.6, 4.4, 5.4, 6.4, 7.4].map((n) => ({ value: String(n), label: `${n}` }))} width={62} title="Title size" />
            <span className="tool-field-label">Body</span>
            <ToolSelect value={String(slide.bodySize || 2.6)} onChange={(value) => patchSlide({ bodySize: Number(value) })} options={[1.8, 2.2, 2.6, 3.2, 4].map((n) => ({ value: String(n), label: `${n}` }))} width={62} title="Body size" />
          </div>
          <div className="tool-row">
            <ToolButton icon={Sparkles} label="Reset text" onClick={() => patchSlide({ titleSize: 5.4, bodySize: 2.6 })} />
          </div>
        </div>
      </RibbonGroup>
    </>
  )

  const insertTab = (
    <>
      <RibbonGroup label="Slides">
        <ToolButton icon={Plus} label="New Slide" variant="large" onClick={() => addSlide('content')} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Media">
        <ToolButton icon={ImageIcon} label="Background image" variant="large" onClick={() => imageInputRef.current?.click()} />
        <ToolButton icon={Square} label="Accent shape" variant="large" active={slide.showAccent} onClick={() => patchSlide({ showAccent: !slide.showAccent })} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Text">
        <ToolButton icon={StickyNote} label="Speaker notes" variant="large" active={notesOpen} onClick={() => setNotesOpen((value) => !value)} />
      </RibbonGroup>
    </>
  )

  const designTab = (
    <>
      <RibbonGroup label="Themes">
        <div className="theme-swatches">
          {THEMES.map((theme) => (
            <button
              key={theme.name}
              className="theme-swatch"
              title={`${theme.name} theme`}
              onClick={() => applyTheme(theme)}
            >
              <span style={{ background: theme.bg }}>
                <i style={{ background: theme.accent }} />
                <i style={{ background: theme.accent, opacity: 0.5 }} />
              </span>
              <small>{theme.name}</small>
            </button>
          ))}
        </div>
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Customize">
        <ColorPicker value={slide.bg} onChange={(value) => patchSlide({ bg: value })} colors={THEMES.map((t) => ({ value: t.bg, label: t.name }))} title="Background color" />
        <ColorPicker value={slide.accent} onChange={(value) => patchSlide({ accent: value })} colors={THEMES.map((t) => ({ value: t.accent, label: t.name }))} title="Accent color" />
        <ToolButton icon={Sparkles} label="Apply to all" variant="large" onClick={() => applyTheme({ bg: slide.bg, accent: slide.accent }, true)} />
      </RibbonGroup>
    </>
  )

  const transitionsTab = (
    <>
      <RibbonGroup label="Transition to this slide">
        <div className="transition-row">
          {TRANSITIONS.map((transition) => (
            <button
              key={transition}
              className={`transition-item ${(slide.transition || 'None') === transition ? 'is-active' : ''}`}
              onClick={() => patchSlide({ transition })}
            >
              <span className="transition-item__box"><Sparkles size={18} /></span>
              <small>{transition}</small>
            </button>
          ))}
        </div>
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Preview">
        <ToolButton icon={Play} label="Preview" variant="large" onClick={() => {
          setPreviewNonce((value) => value + 1)
          onToast?.(`Previewing ${slide.transition || 'None'} transition`)
        }} />
      </RibbonGroup>
    </>
  )

  const animationsTab = (
    <>
      <RibbonGroup label="Animation">
        <RibbonDropdown
          label="Entrance"
          icon={Sparkles}
          items={[
            { label: 'Appear', onClick: () => { patchSlide({ animation: 'appear' }); onToast?.('Appear animation applied') } },
            { label: 'Fade In', onClick: () => { patchSlide({ animation: 'fade' }); onToast?.('Fade In animation applied') } },
            { label: 'Zoom In', onClick: () => { patchSlide({ animation: 'zoom' }); onToast?.('Zoom In animation applied') } },
          ]}
        />
      </RibbonGroup>
      <div className="file-tab-note"><strong>{slide.animation ? `${slide.animation} animation` : 'No animation'}</strong><span>Animations play when the slide appears in a slide show.</span></div>
    </>
  )

  const slideShowTab = (
    <>
      <RibbonGroup label="Start slide show">
        <ToolButton icon={Presentation} label="From beginning" variant="large" onClick={() => { onChange({ ...doc.data, activeSlide: 0 }); setPresenting(true) }} />
        <ToolButton icon={Play} label="From current" variant="large" onClick={() => setPresenting(true)} />
      </RibbonGroup>
    </>
  )

  const viewTab = (
    <>
      <RibbonGroup label="Show">
        <ToolButton icon={StickyNote} label="Notes" variant="large" active={notesOpen} onClick={() => setNotesOpen((value) => !value)} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Zoom">
        <ToolButton icon={ZoomOut} label="Zoom out" variant="large" onClick={() => setZoom((z) => Math.max(60, z - 10))} />
        <ToolButton icon={ZoomIn} label="Zoom in" variant="large" onClick={() => setZoom((z) => Math.min(140, z + 10))} />
        <ToolButton label="Fit" variant="large" onClick={() => setZoom(100)} />
      </RibbonGroup>
      <ToolDivider />
      <div className="file-tab-note"><strong>{zoom}%</strong><span>Slide size: 16:9 widescreen</span></div>
    </>
  )

  const tabs = [
    { label: 'File', content: fileTab },
    { label: 'Home', content: homeTab },
    { label: 'Insert', content: insertTab },
    { label: 'Design', content: designTab },
    { label: 'Transitions', content: transitionsTab },
    { label: 'Animations', content: animationsTab },
    { label: 'Slide Show', content: slideShowTab },
    { label: 'View', content: viewTab },
  ]

  return (
    <div className="editor ppt-editor">
      <EditorHeader doc={doc} type="powerpoint" onRename={onRename} onShare={onShare} onGoHome={onGoHome} />
      <Ribbon tabs={tabs} />
      <div className="ppt-workspace">
        <div className="ppt-thumbnails">
          <div className="ppt-thumbnails__head">
            <span>Slides</span>
            <button title="New slide" onClick={() => addSlide('content')}><Plus size={15} /></button>
          </div>
          <div className="ppt-thumbnails__list">
            {slides.map((item, index) => (
              <button
                key={item.id}
                className={`ppt-thumb ${index === activeIndex ? 'is-active' : ''}`}
                onClick={() => onChange({ ...doc.data, activeSlide: index })}
              >
                <span className="ppt-thumb__number">{index + 1}</span>
                <SlideView slide={item} className="ppt-canvas--mini" />
              </button>
            ))}
          </div>
        </div>
        <div className="ppt-stage">
          <div className="ppt-stage__toolbar">
            <button title="Previous slide" onClick={() => onChange({ ...doc.data, activeSlide: Math.max(0, activeIndex - 1) })} disabled={activeIndex === 0}><ChevronLeft size={17} /></button>
            <button title="Next slide" onClick={() => onChange({ ...doc.data, activeSlide: Math.min(slides.length - 1, activeIndex + 1) })} disabled={activeIndex === slides.length - 1}><ChevronRight size={17} /></button>
            <span className="ppt-stage__counter">Slide {activeIndex + 1} of {slides.length}</span>
            <span className="ppt-stage__spacer" />
            <button title="Move slide left" onClick={() => moveSlide(-1)} disabled={activeIndex === 0}><MoveLeft size={16} /></button>
            <button title="Move slide right" onClick={() => moveSlide(1)} disabled={activeIndex === slides.length - 1}><MoveRight size={16} /></button>
            <button title="Duplicate slide" onClick={duplicateSlide}><Copy size={16} /></button>
            <button title="Delete slide" onClick={deleteSlide}><Trash2 size={16} /></button>
            <button className="ppt-stage__present" onClick={() => setPresenting(true)}><Play size={14} /> Present</button>
          </div>
          <div className="ppt-stage__canvas-wrap">
            <div className="ppt-stage__canvas-inner" style={{ width: `${zoom}%` }}>
              <SlideView
                key={`${slide.id}-${previewNonce}`}
                slide={slide}
                editable
                className={slide.animation ? `ppt-anim-${slide.animation}` : ''}
                onChange={patchSlide}
              />
            </div>
          </div>
        </div>
        {notesOpen && (
          <div className="ppt-notes">
            <div className="ppt-notes__head">Speaker notes</div>
            <textarea
              value={slide.notes || ''}
              placeholder="Add notes for this slide…"
              onChange={(event) => patchSlide({ notes: event.target.value })}
            />
          </div>
        )}
      </div>
      <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImage} />

      {presenting && (
        <div className="present-mode">
          <div className="present-mode__top">
            <span>{doc.title}</span>
            <button onClick={() => setPresenting(false)} title="End slide show"><X size={22} /></button>
          </div>
          <div className="present-mode__stage">
            <SlideView slide={slides[activeIndex]} className="ppt-canvas--present" />
          </div>
          <div className="present-mode__controls">
            <button onClick={() => onChange({ ...doc.data, activeSlide: Math.max(0, activeIndex - 1) })} disabled={activeIndex === 0}><ChevronLeft size={20} /></button>
            <span>{activeIndex + 1} / {slides.length}</span>
            <button onClick={() => onChange({ ...doc.data, activeSlide: Math.min(slides.length - 1, activeIndex + 1) })} disabled={activeIndex === slides.length - 1}><ChevronRight size={20} /></button>
          </div>
        </div>
      )}
    </div>
  )
}
