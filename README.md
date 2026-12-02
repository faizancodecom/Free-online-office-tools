# Free Online Office Tools

A Microsoft 365–inspired office suite built entirely with React. Everything runs in the browser — no backend required.

## Features

- **Browser-style tabs** — open multiple documents at once; every new tab opens the Office dashboard. Tabs and files persist in `localStorage`.
- **Microsoft-like shell** — vertical app rail, ribbon toolbars, browser-style tabs, and share dialog.
- **Word** — rich-text editor with formatting ribbon (fonts, colors, lists, alignment, styles, tables, images, links, page breaks), ruler, zoom, word count, print, and HTML/TXT download.
- **Excel** — real spreadsheet grid with editable cells, formatting, number formats, sheets (add/rename/delete), name box, formula bar, CSV export, and working formulas (`SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT` + arithmetic).
- **PowerPoint** — slide thumbnails, editable slides, layouts, themes, transitions, animations, speaker notes, full presentation mode with keyboard navigation, and HTML deck export.
- **Dashboard** — blank-document cards, searchable/filterable template gallery (18 ready-made templates), and a recent-files list.
- **Keyboard shortcut** — `Ctrl/Cmd + S` confirms auto-save.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173

Production build:

```bash
npm run build
npm run preview
```

## Tech

React 18 + Vite + lucide-react icons. Styling is plain CSS with a Fluent-inspired design system in `src/styles/global.css`.
