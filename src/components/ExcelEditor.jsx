import { useEffect, useRef, useState } from 'react'
import {
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Sigma, FunctionSquare, Table2, Plus, Trash2,
  Download, Printer, FileText, SortAsc, SortDesc,
  Grid3X3, ZoomIn, ZoomOut, PaintBucket, Eraser, ChevronDown,
} from 'lucide-react'
import EditorHeader from './EditorHeader.jsx'
import { Ribbon, RibbonGroup, ToolButton, ToolSelect, ToolDivider, RibbonDropdown, ColorPicker } from './Ribbon.jsx'
import { colLetter, colIndex } from '../data/templates.js'
import { evaluateFormula } from '../utils/formula.js'

const COLS = 26
const ROWS = 80
const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 24].map((n) => ({ value: String(n), label: String(n) }))
const FONTS = ['Aptos', 'Calibri', 'Arial', 'Georgia', 'Times New Roman', 'Courier New']
const TEXT_COLORS = [
  { value: '#000000', label: 'Black' }, { value: '#ffffff', label: 'White' },
  { value: '#c00000', label: 'Red' }, { value: '#0f6cbd', label: 'Blue' },
  { value: '#107c41', label: 'Green' }, { value: '#8764b8', label: 'Purple' },
]
const FILL_COLORS = [
  { value: '#ffffff', label: 'None' }, { value: '#fff2cc', label: 'Yellow' },
  { value: '#dff6dd', label: 'Green' }, { value: '#deecf9', label: 'Blue' },
  { value: '#f4ddff', label: 'Purple' }, { value: '#f3f2f1', label: 'Gray' },
]

const isNumeric = (value) => value !== '' && value != null && !Number.isNaN(Number(value))
const toNumber = (value) => Math.round(Number(value) * 1e10) / 1e10

function parseRef(ref) {
  const match = String(ref).toUpperCase().replace(/\$/g, '').match(/^([A-Z]+)(\d+)$/)
  if (!match) return null
  return { c: colIndex(match[1]), r: Number(match[2]) - 1 }
}

function rangeRefs(range) {
  const [from, to] = range.split(':').map((part) => part.trim().toUpperCase())
  const a = parseRef(from)
  const b = parseRef(to)
  if (!a || !b) return []
  const refs = []
  for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r += 1) {
    for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c += 1) {
      refs.push(`${colLetter(c)}${r + 1}`)
    }
  }
  return refs
}

function resolveValue(sheet, ref, seen = new Set()) {
  if (seen.has(ref)) return '#CYCLE!'
  const raw = sheet.cells[ref]?.raw ?? ''
  if (typeof raw === 'string' && raw.startsWith('=')) {
    const next = new Set(seen)
    next.add(ref)
    const context = {
      getCell: (cellRef) => resolveValue(sheet, cellRef, next),
      expandRange: (from, to) => rangeRefs(`${from}:${to}`).map((cellRef) => resolveValue(sheet, cellRef, next)),
    }
    return evaluateFormula(raw.slice(1), context, next.size)
  }
  return raw
}

function formatDisplay(rawValue, cell) {
  if (!isNumeric(rawValue)) return rawValue
  const number = Number(rawValue)
  if (cell?.format === 'currency') {
    return `$${number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  if (cell?.format === 'percent') return `${toNumber(number * 100)}%`
  return String(number)
}

export default function ExcelEditor({ doc, onChange, onRename, onShare, onGoHome, onNewBlank, onToast }) {
  const sheets = doc.data.sheets
  const sheetIndex = Math.min(doc.data.activeSheet || 0, sheets.length - 1)
  const sheet = sheets[sheetIndex]
  const [selected, setSelected] = useState({ r: 0, c: 0 })
  const [editing, setEditing] = useState(null)
  const [gridlines, setGridlines] = useState(true)
  const [zoom, setZoom] = useState(100)
  const [sortIncludesHeader, setSortIncludesHeader] = useState(false)
  const gridRef = useRef(null)
  const editInputRef = useRef(null)

  const selectedRef = `${colLetter(selected.c)}${selected.r + 1}`
  const selectedCell = sheet.cells[selectedRef] || {}
  const selectedValue = resolveValue(sheet, selectedRef)

  useEffect(() => {
    if (!editing) return
    const input = editInputRef.current
    if (!input) return
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
    // Only refocus when a new cell edit starts, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.nonce])

  const patchSheet = (patch) => {
    onChange({
      ...doc.data,
      sheets: sheets.map((item, index) => (index === sheetIndex ? { ...item, ...patch } : item)),
    })
  }

  const updateCell = (r, c, patch) => {
    const ref = `${colLetter(c)}${r + 1}`
    const current = sheet.cells[ref] || {}
    patchSheet({ cells: { ...sheet.cells, [ref]: { ...current, ...patch } } })
  }

  const clearCell = (r, c) => {
    const ref = `${colLetter(c)}${r + 1}`
    const next = { ...sheet.cells }
    delete next[ref]
    patchSheet({ cells: next })
  }

  const commitEdit = (move) => {
    if (!editing) return
    if (editing.value !== '') updateCell(editing.r, editing.c, { raw: editing.value })
    else clearCell(editing.r, editing.c)
    if (move) setSelected({ r: Math.max(0, Math.min(ROWS - 1, editing.r + move.r)), c: Math.max(0, Math.min(COLS - 1, editing.c + move.c)) })
    setEditing(null)
    gridRef.current?.focus()
  }

  const startEdit = (r, c, initial) => {
    setSelected({ r, c })
    setEditing({ r, c, value: initial ?? (sheet.cells[`${colLetter(c)}${r + 1}`]?.raw || ''), nonce: Date.now() })
  }

  const handleGridKeyDown = (event) => {
    if (editing) return
    const { key, ctrlKey, metaKey } = event
    if (ctrlKey || metaKey) return
    if (key.length === 1) {
      event.preventDefault()
      startEdit(selected.r, selected.c, key)
      return
    }
    const moves = {
      ArrowUp: { r: -1, c: 0 }, ArrowDown: { r: 1, c: 0 },
      ArrowLeft: { r: 0, c: -1 }, ArrowRight: { r: 0, c: 1 },
    }
    if (moves[key]) {
      event.preventDefault()
      setSelected((current) => ({
        r: Math.max(0, Math.min(ROWS - 1, current.r + moves[key].r)),
        c: Math.max(0, Math.min(COLS - 1, current.c + moves[key].c)),
      }))
    } else if (key === 'Enter' || key === 'F2') {
      event.preventDefault()
      startEdit(selected.r, selected.c)
    } else if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault()
      clearCell(selected.r, selected.c)
    }
  }

  const addSheet = () => {
    const name = `Sheet${sheets.length + 1}`
    onChange({ ...doc.data, sheets: [...sheets, { name, cells: {} }], activeSheet: sheets.length })
  }

  const moveCells = ({ shouldDelete, shouldShift, dRow, dCol }) => {
    const next = {}
    Object.entries(sheet.cells).forEach(([ref, cell]) => {
      const parsed = parseRef(ref)
      if (!parsed || shouldDelete(parsed)) return
      if (!shouldShift(parsed)) {
        next[ref] = cell
        return
      }
      const r = parsed.r + dRow
      const c = parsed.c + dCol
      if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return
      const raw = typeof cell.raw === 'string' && cell.raw.startsWith('=')
        ? cell.raw.replace(/\$?([A-Z]{1,3})\$?(\d+)/g, (match, letters, digits) => {
            const target = { c: colIndex(letters), r: Number(digits) - 1 }
            if (!shouldShift(target)) return match
            const nr = target.r + dRow
            const nc = target.c + dCol
            return nr >= 0 && nc >= 0 && nr < ROWS && nc < COLS ? `${colLetter(nc)}${nr + 1}` : '#REF!'
          })
        : cell.raw
      next[`${colLetter(c)}${r + 1}`] = { ...cell, raw }
    })
    patchSheet({ cells: next })
  }

  const insertRow = () => moveCells({ shouldDelete: () => false, shouldShift: (p) => p.r >= selected.r, dRow: 1, dCol: 0 })
  const insertColumn = () => moveCells({ shouldDelete: () => false, shouldShift: (p) => p.c >= selected.c, dRow: 0, dCol: 1 })
  const deleteRow = () => moveCells({ shouldDelete: (p) => p.r === selected.r, shouldShift: (p) => p.r > selected.r, dRow: -1, dCol: 0 })
  const deleteColumn = () => moveCells({ shouldDelete: (p) => p.c === selected.c, shouldShift: (p) => p.c > selected.c, dRow: 0, dCol: -1 })

  const renameSheet = (index) => {
    const name = window.prompt('Rename sheet', sheets[index].name)
    if (name) {
      onChange({
        ...doc.data,
        sheets: sheets.map((item, i) => (i === index ? { ...item, name } : item)),
      })
    }
  }

  const deleteSheet = (index) => {
    if (sheets.length === 1) {
      onToast?.('A workbook needs at least one sheet')
      return
    }
    if (window.confirm(`Delete "${sheets[index].name}"?`)) {
      const next = sheets.filter((_, i) => i !== index)
      onChange({ ...doc.data, sheets: next, activeSheet: Math.max(0, Math.min(index, next.length - 1)) })
    }
  }

  const insertSampleTable = () => {
    const sample = {
      'A1': { raw: 'Item' }, 'B1': { raw: 'Qty' }, 'C1': { raw: 'Price' },
      'A2': { raw: 'Widget' }, 'B2': { raw: '5' }, 'C2': { raw: '12.50' },
      'A3': { raw: 'Gadget' }, 'B3': { raw: '3' }, 'C3': { raw: '24.00' },
      'A4': { raw: 'Total' }, 'C4': { raw: '=B2*C2+B3*C3' },
    }
    patchSheet({ cells: { ...sheet.cells, ...sample } })
    onToast?.('Sample table inserted')
  }

  const autoSum = () => {
    const r = selected.r
    const col = colLetter(selected.c)
    const formula = `=SUM(${col}1:${col}${Math.max(1, r)})`
    updateCell(r, selected.c, { raw: formula })
    setEditing(null)
    onToast?.(`Inserted ${formula}`)
  }

  const sortRows = (ascending) => {
    const col = colLetter(selected.c)
    const firstRow = sortIncludesHeader ? 1 : 2
    const usedRows = new Set()
    Object.entries(sheet.cells).forEach(([ref, cell]) => {
      const parsed = parseRef(ref)
      if (parsed && cell.raw !== undefined && cell.raw !== '' && parsed.r + 1 >= firstRow) {
        usedRows.add(parsed.r + 1)
      }
    })
    const rows = [...usedRows].sort((a, b) => a - b)
    if (rows.length < 2) {
      onToast?.('Need at least two rows to sort')
      return
    }
    const sorted = [...rows].sort((a, b) => {
      const av = String(resolveValue(sheet, `${col}${a}`))
      const bv = String(resolveValue(sheet, `${col}${b}`))
      const result = isNumeric(av) && isNumeric(bv) ? Number(av) - Number(bv) : av.localeCompare(bv)
      return ascending ? result : -result
    })
    const affected = new Set(rows)
    const next = {}
    Object.entries(sheet.cells).forEach(([ref, cell]) => {
      const parsed = parseRef(ref)
      if (!parsed || !affected.has(parsed.r + 1)) next[ref] = cell
    })
    rows.forEach((targetRow, index) => {
      const sourceRow = sorted[index]
      Object.entries(sheet.cells).forEach(([ref, cell]) => {
        const parsed = parseRef(ref)
        if (!parsed || parsed.r + 1 !== sourceRow) return
        let value = cell
        if (sourceRow !== targetRow && typeof cell.raw === 'string' && cell.raw.startsWith('=')) {
          value = {
            ...cell,
            raw: cell.raw.replace(/\$?([A-Z]{1,3})\$?(\d+)/g, (match, letters, digits) =>
              Number(digits) === sourceRow ? `${letters}${targetRow}` : match),
          }
        }
        next[`${colLetter(parsed.c)}${targetRow}`] = value
      })
    })
    patchSheet({ cells: next })
    onToast?.(`Sorted by column ${col} (${ascending ? 'A → Z' : 'Z → A'})`)
  }

  const removeDuplicates = () => {
    const col = colLetter(selected.c)
    const usedRows = new Set()
    Object.keys(sheet.cells).forEach((ref) => {
      const parsed = parseRef(ref)
      if (parsed) usedRows.add(parsed.r + 1)
    })
    const seen = new Set()
    const duplicateRows = new Set()
    ;[...usedRows].sort((a, b) => a - b).forEach((row) => {
      const value = String(resolveValue(sheet, `${col}${row}`)).trim()
      if (!value) return
      if (seen.has(value)) duplicateRows.add(row)
      else seen.add(value)
    })
    const next = { ...sheet.cells }
    duplicateRows.forEach((row) => {
      Object.keys(next).forEach((ref) => {
        const parsed = parseRef(ref)
        if (parsed && parsed.r + 1 === row) delete next[ref]
      })
    })
    patchSheet({ cells: next })
    onToast?.(`Removed ${duplicateRows.size} duplicate row(s) by column ${col}`)
  }

  const downloadCsv = () => {
    let maxRow = 0
    let maxCol = 0
    Object.keys(sheet.cells).forEach((ref) => {
      const parsed = parseRef(ref)
      if (parsed) {
        maxRow = Math.max(maxRow, parsed.r)
        maxCol = Math.max(maxCol, parsed.c)
      }
    })
    const lines = []
    for (let r = 0; r <= maxRow; r += 1) {
      const row = []
      for (let c = 0; c <= maxCol; c += 1) {
        const ref = `${colLetter(c)}${r + 1}`
        const value = String(resolveValue(sheet, ref) ?? '')
        row.push(/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)
      }
      lines.push(row.join(','))
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${doc.title || 'Workbook'}.csv`
    link.click()
    URL.revokeObjectURL(url)
    onToast?.('Downloaded as .csv')
  }

  const applyFormat = (patch) => updateCell(selected.r, selected.c, patch)

  const fileTab = (
    <>
      <RibbonGroup label="File">
        <ToolButton icon={FileText} label="New" variant="large" onClick={() => onNewBlank?.('excel')} />
        <ToolButton icon={Printer} label="Print" variant="large" onClick={() => window.print()} />
        <ToolButton icon={Download} label="Download CSV" variant="large" onClick={downloadCsv} />
      </RibbonGroup>
      <ToolDivider />
      <div className="file-tab-note"><strong>{doc.title}</strong><span>{sheets.length} sheet{sheets.length > 1 ? 's' : ''} · Saved automatically</span></div>
    </>
  )

  const homeTab = (
    <>
      <RibbonGroup label="Font">
        <div className="tool-stack">
          <ToolSelect value={selectedCell.font || 'Aptos'} onChange={(value) => applyFormat({ font: value })} options={FONTS.map((f) => ({ value: f, label: f }))} width={128} title="Font" />
          <div className="tool-row">
            <ToolSelect value={selectedCell.fontSize || '11'} onChange={(value) => applyFormat({ fontSize: value })} options={FONT_SIZES} width={62} title="Font size" />
            <ToolButton icon={Bold} label="Bold" active={selectedCell.bold} onClick={() => applyFormat({ bold: !selectedCell.bold })} />
            <ToolButton icon={Italic} label="Italic" active={selectedCell.italic} onClick={() => applyFormat({ italic: !selectedCell.italic })} />
            <ToolButton icon={Underline} label="Underline" active={selectedCell.underline} onClick={() => applyFormat({ underline: !selectedCell.underline })} />
            <ColorPicker value={selectedCell.color || '#000000'} onChange={(value) => applyFormat({ color: value })} colors={TEXT_COLORS} title="Font color" />
          </div>
          <div className="tool-row">
            <ColorPicker value={selectedCell.fill || '#ffffff'} onChange={(value) => applyFormat({ fill: value })} colors={FILL_COLORS} title="Fill color" />
            <ToolButton icon={AlignLeft} label="Align left" active={!selectedCell.align || selectedCell.align === 'left'} onClick={() => applyFormat({ align: 'left' })} />
            <ToolButton icon={AlignCenter} label="Center" active={selectedCell.align === 'center'} onClick={() => applyFormat({ align: 'center' })} />
            <ToolButton icon={AlignRight} label="Align right" active={selectedCell.align === 'right'} onClick={() => applyFormat({ align: 'right' })} />
          </div>
        </div>
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Number">
        <ToolSelect
          value={selectedCell.format || 'general'}
          onChange={(value) => applyFormat({ format: value })}
          options={[{ value: 'general', label: 'General' }, { value: 'currency', label: 'Currency' }, { value: 'percent', label: 'Percentage' }]}
          width={110}
          title="Number format"
        />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Editing">
        <ToolButton icon={Eraser} label="Clear" variant="large" onClick={() => clearCell(selected.r, selected.c)} />
      </RibbonGroup>
    </>
  )

  const insertTab = (
    <>
      <RibbonGroup label="Tables">
        <ToolButton icon={Table2} label="Sample table" variant="large" onClick={insertSampleTable} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Sheets">
        <ToolButton icon={Plus} label="New sheet" variant="large" onClick={addSheet} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Rows & columns">
        <ToolButton icon={Plus} label="Insert row" variant="large" onClick={insertRow} />
        <ToolButton icon={Plus} label="Insert column" variant="large" onClick={insertColumn} />
        <ToolButton icon={Trash2} label="Delete row" variant="large" onClick={deleteRow} />
        <ToolButton icon={Trash2} label="Delete column" variant="large" onClick={deleteColumn} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Functions">
        <ToolButton icon={FunctionSquare} label="Insert function" variant="large" onClick={() => {
          updateCell(selected.r, selected.c, { raw: '=SUM(' })
          startEdit(selected.r, selected.c, '=SUM(')
        }} />
      </RibbonGroup>
    </>
  )

  const formulasTab = (
    <>
      <RibbonGroup label="Function library">
        <ToolButton icon={Sigma} label="AutoSum" variant="large" onClick={autoSum} />
        <RibbonDropdown
          label="More functions"
          icon={FunctionSquare}
          items={[
            { label: 'SUM', hint: 'Add values', onClick: () => updateCell(selected.r, selected.c, { raw: '=SUM(A1:A10)' }) },
            { label: 'AVERAGE', hint: 'Average of values', onClick: () => updateCell(selected.r, selected.c, { raw: '=AVERAGE(A1:A10)' }) },
            { label: 'MIN', hint: 'Smallest value', onClick: () => updateCell(selected.r, selected.c, { raw: '=MIN(A1:A10)' }) },
            { label: 'MAX', hint: 'Largest value', onClick: () => updateCell(selected.r, selected.c, { raw: '=MAX(A1:A10)' }) },
            { label: 'COUNT', hint: 'Count numbers', onClick: () => updateCell(selected.r, selected.c, { raw: '=COUNT(A1:A10)' }) },
            { label: 'IF', hint: 'Conditional result', onClick: () => updateCell(selected.r, selected.c, { raw: '=IF(A1>0,"Yes","No")' }) },
            { label: 'ROUND', hint: 'Round a number', onClick: () => updateCell(selected.r, selected.c, { raw: '=ROUND(A1,2)' }) },
            { label: 'ABS', hint: 'Absolute value', onClick: () => updateCell(selected.r, selected.c, { raw: '=ABS(A1)' }) },
            { label: 'CONCAT', hint: 'Join text', onClick: () => updateCell(selected.r, selected.c, { raw: '=CONCAT(A1," ",B1)' }) },
          ]}
        />
      </RibbonGroup>
      <ToolDivider />
      <div className="file-tab-note">
        <strong>Current cell: {selectedRef}</strong>
        <span>Start a formula with = , for example =SUM(A1:A5)</span>
      </div>
    </>
  )

  const dataTab = (
    <>
      <RibbonGroup label="Sort">
        <ToolButton icon={SortAsc} label="Sort A → Z" variant="large" onClick={() => sortRows(true)} />
        <ToolButton icon={SortDesc} label="Sort Z → A" variant="large" onClick={() => sortRows(false)} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Data tools">
        <ToolButton icon={PaintBucket} label="Remove duplicates" variant="large" onClick={removeDuplicates} />
      </RibbonGroup>
    </>
  )

  const viewTab = (
    <>
      <RibbonGroup label="Show">
        <ToolButton icon={Grid3X3} label="Gridlines" variant="large" active={gridlines} onClick={() => setGridlines((value) => !value)} />
      </RibbonGroup>
      <ToolDivider />
      <RibbonGroup label="Zoom">
        <ToolButton icon={ZoomOut} label="Zoom out" variant="large" onClick={() => setZoom((z) => Math.max(60, z - 10))} />
        <ToolButton icon={ZoomIn} label="Zoom in" variant="large" onClick={() => setZoom((z) => Math.min(160, z + 10))} />
        <ToolButton label="100%" variant="large" onClick={() => setZoom(100)} />
      </RibbonGroup>
    </>
  )

  const tabs = [
    { label: 'File', content: fileTab },
    { label: 'Home', content: homeTab },
    { label: 'Insert', content: insertTab },
    { label: 'Formulas', content: formulasTab },
    { label: 'Data', content: dataTab },
    { label: 'View', content: viewTab },
  ]

  return (
    <div className="editor excel-editor">
      <EditorHeader doc={doc} type="excel" onRename={onRename} onShare={onShare} onGoHome={onGoHome} />
      <Ribbon tabs={tabs} />
      <div className="formula-bar">
        <input
          className="formula-bar__name"
          value={selectedRef}
          aria-label="Name box"
          onChange={(event) => {
            const parsed = parseRef(event.target.value)
            if (parsed && parsed.r < ROWS && parsed.c < COLS) setSelected({ r: parsed.r, c: parsed.c })
          }}
        />
        <span className="formula-bar__divider" />
        <span className="formula-bar__fx">fx</span>
        <input
          className="formula-bar__input"
          value={editing ? editing.value : (selectedCell.raw || '')}
          aria-label="Formula bar"
          placeholder="Enter a value or formula"
          onChange={(event) => {
            const value = event.target.value
            updateCell(selected.r, selected.c, { raw: value })
          }}
        />
      </div>
      <div className="excel-workspace">
        <div className="excel-grid-scroll">
          <div
            ref={gridRef}
            className={`excel-grid ${gridlines ? '' : 'excel-grid--no-lines'}`}
            style={{ zoom: `${zoom}%` }}
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
          >
            <div className="excel-corner" />
            {Array.from({ length: COLS }, (_, c) => (
              <div key={`col-${c}`} className={`excel-col-header ${selected.c === c ? 'is-highlighted' : ''}`}>
                {colLetter(c)}
              </div>
            ))}
            {Array.from({ length: ROWS }, (_, r) => (
              <div key={`row-${r}`} className="excel-row" role="row">
                <div className={`excel-rownum ${selected.r === r ? 'is-highlighted' : ''}`}>{r + 1}</div>
                {Array.from({ length: COLS }, (_, c) => {
                  const ref = `${colLetter(c)}${r + 1}`
                  const cell = sheet.cells[ref] || {}
                  const value = formatDisplay(resolveValue(sheet, ref), cell)
                  const isSelected = selected.r === r && selected.c === c
                  const style = {
                    fontFamily: cell.font || undefined,
                    fontSize: cell.fontSize ? `${cell.fontSize}px` : undefined,
                    fontWeight: cell.bold ? 700 : undefined,
                    fontStyle: cell.italic ? 'italic' : undefined,
                    textDecoration: cell.underline ? 'underline' : undefined,
                    color: cell.color || undefined,
                    background: cell.fill && cell.fill !== '#ffffff' ? cell.fill : undefined,
                    textAlign: cell.align || (isNumeric(value) ? 'right' : 'left'),
                  }
                  return (
                    <div
                      key={ref}
                      role="gridcell"
                      className={`excel-cell ${isSelected ? 'is-selected' : ''} ${typeof value === 'string' && value.startsWith('#') ? 'is-error' : ''}`}
                      style={style}
                      title={typeof cell.raw === 'string' && cell.raw.startsWith('=') ? `${cell.raw} → ${value}` : undefined}
                      onMouseDown={() => {
                        if (editing) commitEdit()
                        setSelected({ r, c })
                        gridRef.current?.focus()
                      }}
                      onDoubleClick={() => startEdit(r, c)}
                    >
                      {editing && editing.r === r && editing.c === c ? (
                        <input
                          ref={editInputRef}
                          className="excel-cell__input"
                          value={editing.value}
                          onChange={(event) => setEditing({ ...editing, value: event.target.value })}
                          onBlur={() => commitEdit()}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') { event.preventDefault(); commitEdit({ r: 1, c: 0 }) }
                            else if (event.key === 'Tab') { event.preventDefault(); commitEdit({ r: 0, c: 1 }) }
                            else if (event.key === 'Escape') { event.preventDefault(); setEditing(null) }
                          }}
                        />
                      ) : value}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="excel-sheetbar">
        <button className="excel-sheetbar__add" title="New sheet" onClick={addSheet}><Plus size={16} /></button>
        <button className="excel-sheetbar__add" title="Delete current sheet" onClick={() => deleteSheet(sheetIndex)}><Trash2 size={15} /></button>
        {sheets.map((item, index) => (
          <button
            key={index}
            className={`sheet-tab ${index === sheetIndex ? 'is-active' : ''}`}
            onClick={() => onChange({ ...doc.data, activeSheet: index })}
            onDoubleClick={() => renameSheet(index)}
            onContextMenu={(event) => { event.preventDefault(); deleteSheet(index) }}
            title="Double-click to rename · Right-click to delete"
          >
            {item.name} {index === sheetIndex && <ChevronDown size={12} />}
          </button>
        ))}
        <span className="excel-sheetbar__spacer" />
        <span className="excel-sheetbar__status">Ready · {selectedRef} = {String(selectedValue || '')}</span>
      </div>
    </div>
  )
}
