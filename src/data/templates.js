import { uid } from '../utils/storage.js'

export const APPS = {
  word: {
    key: 'word',
    name: 'Word',
    fullName: 'Microsoft Word',
    letter: 'W',
    color: '#185abd',
    accent: '#2b579a',
    description: 'Create and share beautiful documents.',
  },
  excel: {
    key: 'excel',
    name: 'Excel',
    fullName: 'Microsoft Excel',
    letter: 'X',
    color: '#107c41',
    accent: '#217346',
    description: 'Organize, analyze and visualize data.',
  },
  powerpoint: {
    key: 'powerpoint',
    name: 'PowerPoint',
    fullName: 'Microsoft PowerPoint',
    letter: 'P',
    color: '#c43e1c',
    accent: '#b7472a',
    description: 'Build presentations that stand out.',
  },
}

export const NEW_LABELS = {
  word: 'Document',
  excel: 'Workbook',
  powerpoint: 'Presentation',
}

export function createDefaultData(type) {
  if (type === 'word') return { html: '' }
  if (type === 'excel') return { sheets: [{ name: 'Sheet1', cells: {} }], activeSheet: 0 }
  return {
    slides: [
      {
        id: uid('slide'),
        title: 'Click to add title',
        body: 'Click to add text',
        layout: 'title',
        bg: '#ffffff',
        accent: '#0f6cbd',
      },
    ],
    activeSlide: 0,
  }
}

export function createBlankSlide(index = 0) {
  return {
    id: uid('slide'),
    title: `Click to add title ${index + 1}`,
    body: 'Click to add text',
    layout: 'content',
    bg: '#ffffff',
    accent: '#0f6cbd',
  }
}

/* ---------- helpers for building template data ---------- */

function sheetFromRows(rows, name = 'Sheet1') {
  const cells = {}
  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value !== undefined && value !== '') cells[`${colLetter(c)}${r + 1}`] = { raw: String(value) }
    })
  })
  return { name, cells }
}

export function colLetter(index) {
  let n = index + 1
  let result = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    result = String.fromCharCode(65 + rem) + result
    n = Math.floor((n - 1) / 26)
  }
  return result
}

export function colIndex(letters) {
  return letters
    .toUpperCase()
    .split('')
    .reduce((acc, ch) => acc * 26 + (ch.charCodeAt(0) - 64), 0) - 1
}

const styled = (raw, extra = {}) => ({ raw: String(raw), ...extra })

/* ---------- templates ---------- */

export const TEMPLATES = [
  /* Word */
  {
    id: 'tpl-resume',
    type: 'word',
    name: 'Modern resume',
    category: 'Resume',
    description: 'A clean, professional one-page CV.',
    accent: '#185abd',
    data: {
      html: `<h1>Alex Morgan</h1><p class="doc-subtitle">Product Designer · alex.morgan@email.com · (555) 010-2040</p><hr/><h2>Profile</h2><p>Product designer with 8+ years of experience crafting simple, human-centered digital products. I turn complex problems into elegant, usable solutions.</p><h2>Experience</h2><h3>Senior Product Designer — Northstar Studio</h3><p><em>2021 – Present</em></p><ul><li>Led the redesign of the core dashboard, improving task completion by 34%.</li><li>Built and maintained a 60+ component design system used by four product teams.</li><li>Partnered with research and engineering to ship 12 major releases.</li></ul><h3>Product Designer — Bright Labs</h3><p><em>2017 – 2021</em></p><ul><li>Designed mobile onboarding that lifted activation from 52% to 71%.</li><li>Created prototypes and ran usability tests with 100+ participants.</li></ul><h2>Education</h2><p>BFA, Graphic Design — University of Arts</p>`,
    },
  },
  {
    id: 'tpl-report',
    type: 'word',
    name: 'Business report',
    category: 'Business',
    description: 'Structured report with headings and tables.',
    accent: '#2b579a',
    data: {
      html: `<h1>Quarterly Business Report</h1><p class="doc-subtitle">Q3 2026 · Prepared by the Operations Team</p><hr/><h2>Executive summary</h2><p>This quarter delivered strong growth across all product lines. Revenue increased 18% year over year while operating costs remained flat, resulting in the highest quarterly margin in company history.</p><h2>Key metrics</h2><table class="doc-table"><thead><tr><th>Metric</th><th>Q2</th><th>Q3</th><th>Change</th></tr></thead><tbody><tr><td>Revenue</td><td>$1.24M</td><td>$1.46M</td><td>+18%</td></tr><tr><td>New customers</td><td>340</td><td>412</td><td>+21%</td></tr><tr><td>Operating margin</td><td>22%</td><td>27%</td><td>+5 pts</td></tr></tbody></table><h2>Recommendations</h2><ol><li>Continue investment in the self-serve onboarding flow.</li><li>Expand the customer success team to support growth.</li><li>Review pricing for the enterprise tier before Q4.</li></ol>`,
    },
  },
  {
    id: 'tpl-meeting',
    type: 'word',
    name: 'Meeting notes',
    category: 'Business',
    description: 'Agenda, discussion points and action items.',
    accent: '#0f6cbd',
    data: {
      html: `<h1>Meeting Notes</h1><p class="doc-subtitle">Date: ____________  ·  Attendees: ____________</p><h2>Agenda</h2><ol><li>Project status update</li><li>Blockers and risks</li><li>Next steps</li></ol><h2>Discussion</h2><p></p><h2>Action items</h2><table class="doc-table"><thead><tr><th>Task</th><th>Owner</th><th>Due</th></tr></thead><tbody><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></tbody></table>`,
    },
  },
  {
    id: 'tpl-letter',
    type: 'word',
    name: 'Cover letter',
    category: 'Resume',
    description: 'A polished, customizable cover letter.',
    accent: '#5b5fc7',
    data: {
      html: `<h1>Cover Letter</h1><p class="doc-subtitle">Your Name · Your Address · City, State</p><p>Today’s date</p><p>Hiring Manager<br/>Company Name<br/>Company Address</p><p>Dear Hiring Manager,</p><p>I am writing to apply for the position advertised on your careers page. With a strong background in [your field] and a passion for [what you love], I believe I would be a great addition to your team.</p><p>In my most recent role, I [key achievement] which resulted in [measurable outcome]. I am excited about the opportunity to bring that same energy to Company Name.</p><p>Thank you for your time and consideration. I look forward to speaking with you soon.</p><p>Sincerely,<br/>Your Name</p>`,
    },
  },
  {
    id: 'tpl-proposal',
    type: 'word',
    name: 'Project proposal',
    category: 'Business',
    description: 'Scope, timeline, budget and deliverables.',
    accent: '#8764b8',
    data: {
      html: `<h1>Project Proposal</h1><p class="doc-subtitle">Prepared for: Client Name · Date: ____________</p><h2>Overview</h2><p>Describe the problem, the goals of the project, and the expected outcome in a few clear sentences.</p><h2>Scope of work</h2><ul><li>Discovery and research</li><li>Design and prototyping</li><li>Implementation and testing</li><li>Launch and handover</li></ul><h2>Timeline</h2><table class="doc-table"><thead><tr><th>Phase</th><th>Duration</th><th>Deliverable</th></tr></thead><tbody><tr><td>Discovery</td><td>Week 1–2</td><td>Research summary</td></tr><tr><td>Design</td><td>Week 3–5</td><td>Design mockups</td></tr><tr><td>Build</td><td>Week 6–10</td><td>Working product</td></tr></tbody></table><h2>Budget</h2><p>Total estimated cost: ____________</p>`,
    },
  },
  {
    id: 'tpl-invoice',
    type: 'word',
    name: 'Invoice',
    category: 'Business',
    description: 'Simple, professional invoice layout.',
    accent: '#038387',
    data: {
      html: `<h1>INVOICE</h1><p class="doc-subtitle">Invoice #: INV-2026-001 · Date: ____________</p><table class="doc-table"><thead><tr><th>Bill to</th><th>From</th></tr></thead><tbody><tr><td>Client Name<br/>Client Address<br/>City, State</td><td>Your Company<br/>Your Address<br/>City, State</td></tr></tbody></table><h2>Items</h2><table class="doc-table"><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody><tr><td>Professional services</td><td>10</td><td>$120.00</td><td>$1,200.00</td></tr><tr><td></td><td></td><td></td><td></td></tr></tbody></table><h3>Total due: $1,200.00</h3><p>Thank you for your business!</p>`,
    },
  },

  /* Excel */
  {
    id: 'tpl-budget',
    type: 'excel',
    name: 'Personal budget',
    category: 'Finance',
    description: 'Track income, expenses and savings.',
    accent: '#107c41',
    data: {
      sheets: [
        sheetFromRows([
          ['Monthly Budget', '', '', ''],
          ['Category', 'Planned', 'Actual', 'Difference'],
          ['Housing', 1500, 1500, '=B3-C3'],
          ['Groceries', 450, 512, '=B4-C4'],
          ['Transport', 200, 165, '=B5-C5'],
          ['Utilities', 150, 138, '=B6-C6'],
          ['Entertainment', 100, 95, '=B7-C7'],
          ['Total', '=SUM(B3:B7)', '=SUM(C3:C7)', '=B8-C8'],
        ]),
      ],
      activeSheet: 0,
    },
  },
  {
    id: 'tpl-expenses',
    type: 'excel',
    name: 'Expense tracker',
    category: 'Finance',
    description: 'Log every expense with categories.',
    accent: '#217346',
    data: {
      sheets: [
        sheetFromRows([
          ['Date', 'Description', 'Category', 'Amount'],
          ['2026-12-01', 'Coffee', 'Food', 4.5],
          ['2026-12-01', 'Office supplies', 'Work', 32.99],
          ['2026-12-02', 'Groceries', 'Food', 86.4],
          ['', '', 'Total', '=SUM(D2:D100)'],
        ]),
      ],
      activeSheet: 0,
    },
  },
  {
    id: 'tpl-sales',
    type: 'excel',
    name: 'Sales dashboard',
    category: 'Business',
    description: 'Regional sales figures with totals.',
    accent: '#0f6cbd',
    data: {
      sheets: [
        sheetFromRows([
          ['Region', 'Q1', 'Q2', 'Q3', 'Q4', 'Total', 'Average'],
          ['North', 120, 145, 160, 178, '=SUM(B2:E2)', '=AVERAGE(B2:E2)'],
          ['South', 98, 112, 130, 141, '=SUM(B3:E3)', '=AVERAGE(B3:E3)'],
          ['East', 140, 155, 149, 172, '=SUM(B4:E4)', '=AVERAGE(B4:E4)'],
          ['West', 88, 95, 110, 128, '=SUM(B5:E5)', '=AVERAGE(B5:E5)'],
          ['Total', '=SUM(B2:B5)', '=SUM(C2:C5)', '=SUM(D2:D5)', '=SUM(E2:E5)', '=SUM(F2:F5)', '=AVERAGE(G2:G5)'],
        ]),
      ],
      activeSheet: 0,
    },
  },
  {
    id: 'tpl-timesheet',
    type: 'excel',
    name: 'Timesheet',
    category: 'Work',
    description: 'Weekly hours and pay calculation.',
    accent: '#498205',
    data: {
      sheets: [
        sheetFromRows([
          ['Day', 'Start', 'End', 'Hours', 'Task'],
          ['Monday', '09:00', '17:00', '=C2-B2', 'Project work'],
          ['Tuesday', '09:00', '18:00', '=C3-B3', 'Meetings'],
          ['Wednesday', '10:00', '17:00', '=C4-B4', 'Project work'],
          ['Thursday', '09:00', '17:30', '=C5-B5', 'Testing'],
          ['Friday', '09:00', '16:00', '=C6-B6', 'Documentation'],
          ['Total hours', '', '', '=SUM(D2:D6)', ''],
        ]),
      ],
      activeSheet: 0,
    },
  },
  {
    id: 'tpl-inventory',
    type: 'excel',
    name: 'Inventory list',
    category: 'Work',
    description: 'Track stock levels and reorder points.',
    accent: '#008272',
    data: {
      sheets: [
        sheetFromRows([
          ['Item', 'SKU', 'Category', 'In stock', 'Reorder at'],
          ['Notebook', 'NB-001', 'Stationery', 48, 20],
          ['Ballpoint pen', 'PN-014', 'Stationery', 12, 25],
          ['Stapler', 'ST-002', 'Office', 7, 10],
          ['Printer paper', 'PP-100', 'Office', 85, 40],
          ['Total items', '', '', '=SUM(D2:D5)', ''],
        ]),
      ],
      activeSheet: 0,
    },
  },
  {
    id: 'tpl-planner',
    type: 'excel',
    name: 'Weekly planner',
    category: 'Work',
    description: 'Plan tasks across the week.',
    accent: '#605e5c',
    data: {
      sheets: [
        sheetFromRows([
          ['Task', 'Owner', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Status'],
          ['Design review', 'Alex', '✓', '', '', '', '', 'Done'],
          ['Update roadmap', 'Sam', '', '✓', '', '', '', 'In progress'],
          ['Team sync', 'All', '', '', '✓', '', '', 'Done'],
          ['Publish release', 'Jordan', '', '', '', '', '✓', 'Planned'],
          ['', '', '', '', '', '', '', ''],
          ['', '', '', '', '', '', '', ''],
        ]),
      ],
      activeSheet: 0,
    },
  },

  /* PowerPoint */
  {
    id: 'tpl-pitch',
    type: 'powerpoint',
    name: 'Business pitch',
    category: 'Business',
    description: 'A compelling starter deck for your idea.',
    accent: '#c43e1c',
    data: {
      slides: [
        { id: uid('slide'), title: 'Your Big Idea', body: 'A subtitle that explains the value in one sentence', layout: 'title', bg: '#0f6cbd', accent: '#ffffff' },
        { id: uid('slide'), title: 'The problem', body: '• Customers struggle with slow, fragmented workflows\n• Existing tools are expensive and hard to use\n• There is a clear gap in the market', layout: 'content', bg: '#ffffff', accent: '#0f6cbd' },
        { id: uid('slide'), title: 'Our solution', body: '• One simple, connected platform\n• Designed for speed and clarity\n• Affordable for teams of every size', layout: 'content', bg: '#ffffff', accent: '#0f6cbd' },
        { id: uid('slide'), title: 'Market opportunity', body: '$12B market growing 18% annually', layout: 'section', bg: '#107c41', accent: '#ffffff' },
        { id: uid('slide'), title: 'Thank you', body: 'Questions? Let’s talk.', layout: 'title', bg: '#0f6cbd', accent: '#ffffff' },
      ],
      activeSlide: 0,
    },
  },
  {
    id: 'tpl-update',
    type: 'powerpoint',
    name: 'Project update',
    category: 'Business',
    description: 'Share progress, risks and next steps.',
    accent: '#0f6cbd',
    data: {
      slides: [
        { id: uid('slide'), title: 'Project Status Update', body: 'Q3 2026 · Team Alpha', layout: 'title', bg: '#ffffff', accent: '#0f6cbd' },
        { id: uid('slide'), title: 'Where we are', body: '• 3 of 4 milestones completed\n• On track for the October launch\n• Budget usage: 68%', layout: 'content', bg: '#ffffff', accent: '#0f6cbd' },
        { id: uid('slide'), title: 'Highlights', body: '• Shipped the new dashboard\n• Improved load time by 40%\n• Onboarded 12 new users', layout: 'content', bg: '#ffffff', accent: '#0f6cbd' },
        { id: uid('slide'), title: 'Risks & next steps', body: '• Vendor API delay\n• Hiring for QA\n• Final review on Oct 14', layout: 'content', bg: '#ffffff', accent: '#0f6cbd' },
      ],
      activeSlide: 0,
    },
  },
  {
    id: 'tpl-training',
    type: 'powerpoint',
    name: 'Training deck',
    category: 'Education',
    description: 'Teach a topic with clear sections.',
    accent: '#8764b8',
    data: {
      slides: [
        { id: uid('slide'), title: 'Welcome to the Training', body: 'Presented by Your Name', layout: 'title', bg: '#8764b8', accent: '#ffffff' },
        { id: uid('slide'), title: 'Agenda', body: '• Introduction\n• Core concepts\n• Hands-on example\n• Q&A', layout: 'content', bg: '#ffffff', accent: '#8764b8' },
        { id: uid('slide'), title: 'Key concepts', body: '• Start with the basics\n• Build up step by step\n• Practice with real examples', layout: 'content', bg: '#ffffff', accent: '#8764b8' },
        { id: uid('slide'), title: 'Let’s practice', body: 'Open your workbook and follow along', layout: 'section', bg: '#8764b8', accent: '#ffffff' },
        { id: uid('slide'), title: 'Questions?', body: 'Thank you for joining!', layout: 'title', bg: '#ffffff', accent: '#8764b8' },
      ],
      activeSlide: 0,
    },
  },
  {
    id: 'tpl-portfolio',
    type: 'powerpoint',
    name: 'Portfolio',
    category: 'Creative',
    description: 'Showcase your work beautifully.',
    accent: '#d13438',
    data: {
      slides: [
        { id: uid('slide'), title: 'Alex Morgan', body: 'Product Designer · Portfolio 2026', layout: 'title', bg: '#202020', accent: '#ffffff' },
        { id: uid('slide'), title: 'Selected work', body: '• Dashboard redesign\n• Mobile onboarding\n• Design system', layout: 'content', bg: '#ffffff', accent: '#d13438' },
        { id: uid('slide'), title: 'About me', body: 'I design simple products that people love to use.', layout: 'section', bg: '#d13438', accent: '#ffffff' },
        { id: uid('slide'), title: 'Get in touch', body: 'hello@example.com', layout: 'title', bg: '#202020', accent: '#ffffff' },
      ],
      activeSlide: 0,
    },
  },
  {
    id: 'tpl-launch',
    type: 'powerpoint',
    name: 'Product launch',
    category: 'Business',
    description: 'Announce a new product or feature.',
    accent: '#038387',
    data: {
      slides: [
        { id: uid('slide'), title: 'Introducing Nova', body: 'The faster, simpler way to work together', layout: 'title', bg: '#038387', accent: '#ffffff' },
        { id: uid('slide'), title: 'Why we built it', body: '• Teams waste time switching tools\n• Information gets lost\n• Good work deserves better tools', layout: 'content', bg: '#ffffff', accent: '#038387' },
        { id: uid('slide'), title: 'What’s inside', body: '• Real-time collaboration\n• Smart templates\n• Works everywhere', layout: 'content', bg: '#ffffff', accent: '#038387' },
        { id: uid('slide'), title: 'Available today', body: 'Try it free at example.com', layout: 'section', bg: '#038387', accent: '#ffffff' },
      ],
      activeSlide: 0,
    },
  },
]
