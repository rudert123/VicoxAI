# Design Guidelines: AI Learning Bot Dashboard

## Design Approach

**Selected Approach:** Design System with Linear + Material Design inspiration

**Justification:** This is a utility-focused, information-dense technical dashboard requiring efficiency, clarity, and consistency. Drawing from Linear's clean developer-focused aesthetic combined with Material Design's robust data visualization patterns.

**Key Design Principles:**
1. Information clarity over visual flourish
2. Efficient data scanning and quick action access
3. Consistent patterns for predictable interaction
4. Technical precision with approachable interface

---

## Core Design Elements

### Typography

**Font Stack:**
- Primary: Inter (via Google Fonts CDN)
- Monospace: JetBrains Mono (for code, logs, API responses)

**Type Scale:**
- Display Headings: text-4xl (36px), font-bold
- Section Titles: text-2xl (24px), font-semibold
- Subsection Headers: text-lg (18px), font-medium
- Body Text: text-base (16px), font-normal
- Small Labels/Meta: text-sm (14px), font-medium
- Code/Logs: text-sm (14px), font-mono

**Line Heights:**
- Headings: leading-tight
- Body: leading-relaxed
- Code blocks: leading-normal

---

### Layout System

**Spacing Primitives:** Tailwind units 2, 4, 6, 8, 12, 16
- Micro spacing (gaps, padding): 2, 4
- Component internal: 4, 6, 8
- Section spacing: 8, 12, 16

**Grid Structure:**
- Sidebar navigation: Fixed 64px (collapsed) or 240px (expanded)
- Main content area: Fluid with max-w-7xl container
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 with gap-6

**Breakpoints:**
- Mobile-first approach
- Stack to single column on mobile
- 2-column at md:, 3-column at lg: for stat cards
- Full-width tables with horizontal scroll on mobile

---

## Component Library

### Navigation Structure

**Top Bar (h-16):**
- Logo/title (left)
- Global search bar (center)
- User menu, notification bell, settings icon (right)
- Subtle bottom border separator

**Sidebar (Fixed, full-height):**
- Collapsible with icon-only state (64px) or expanded (240px)
- Navigation items with icons (Heroicons)
- Active state indicator (left border accent)
- Sections: Dashboard, Console, Scheduler, Knowledge, Logs, Settings
- Auto-collapse on mobile, overlay drawer pattern

### Dashboard Components

**Stat Cards (Critical Metrics):**
- 3-column grid on desktop (Real-time Status, Total Knowledge, API Requests Today)
- Each card: icon + label + large number + change indicator
- Subtle border, rounded corners (rounded-lg)
- Padding: p-6

**Activity Timeline:**
- Vertical timeline showing recent scraping activities
- Each entry: timestamp (left, text-sm, monospace) + icon + event description
- Max height with scroll (max-h-96, overflow-y-auto)

**Live Scraping Monitor:**
- List view with source name + status badge + last update time
- Real-time update indicators (pulsing dot for active)
- Progress bars for ongoing scrapes

**Learning Progress Section:**
- Horizontal bar chart showing knowledge growth over time
- Source breakdown (BBC News, Reuters, TechCrunch percentages)
- Total entries counter with sparkline trend

### API Testing Console

**Chat Interface Layout:**
- Two-column split (lg:) or stacked on mobile
- Left: Input area with examples/quick actions
- Right: Response display area

**Input Section:**
- Large textarea (min-h-32) with placeholder "Ask anything... (try 'hai')"
- Send button (primary action, rounded-lg, px-6 py-3)
- Quick action chips below: "Ask about latest news", "Get statistics", "Check status"

**Response Display:**
- Message bubbles (user right-aligned, bot left-aligned)
- Code syntax highlighting for API responses (using highlight.js via CDN)
- Timestamp for each message (text-xs)
- Scrollable container (max-h-screen overflow-y-auto)
- Copy response button on hover

### Scheduler Configuration

**Interval Selector:**
- Grid of preset buttons (5 sec, 1 min, 5 min, 30 min, 1 hour, Daily)
- Active state clearly indicated
- Custom interval input field with validation
- Visual cron-like display showing next run time

**Source Configuration:**
- Toggle switches for each source (BBC News, Reuters, TechCrunch)
- Per-source interval override option
- Enable/disable all quick action

**Schedule Timeline Visualization:**
- Horizontal timeline showing upcoming scraping events
- Next 24 hours visible
- Different markers for different sources

### Knowledge Base Viewer

**Search & Filter Bar:**
- Full-width search input with icon (magnifying glass, Heroicons)
- Filter dropdowns: Source, Date Range, Topic
- Results count indicator
- Sort options: Newest, Relevance, Source

**Knowledge Cards Grid:**
- Masonry-style grid or standard 2-column (md:)
- Each card: title (text-lg, font-semibold) + excerpt (text-sm) + metadata (source, date, topics)
- Expand/collapse for full content
- External link icon for source URL

**Pagination:**
- Standard numbered pagination at bottom
- Items per page selector (25, 50, 100)

### Logs Viewer

**Log Controls:**
- Level filter: ALL, INFO, WARNING, ERROR (tabs pattern)
- Date picker for time range
- Auto-refresh toggle
- Download logs button (export as .txt)

**Log Display:**
- Terminal-style monospace display
- Each line: timestamp + level badge + message
- Syntax highlighting for structured data (JSON)
- Fixed-height container with virtual scrolling for performance
- Line numbers (optional toggle)

**Log Entry Structure:**
```
[2024-01-15 14:30:22] [INFO] Scraping initiated: BBC News
[2024-01-15 14:30:25] [SUCCESS] Retrieved 15 articles
[2024-01-15 14:30:26] [LEARNING] Processing with OpenAI...
```

### Settings Panel

**Configuration Sections:**
- API Keys (masked input fields with show/hide toggle)
- GitHub Backup Settings (repo info, auto-backup toggle, manual backup button)
- Scraping Configuration (User-Agent list, timeout settings, retry logic)
- AI Model Selection (OpenAI dropdown with model options)
- Notifications (email/webhook alerts for errors)

**Form Pattern:**
- Label above input (text-sm, font-medium)
- Input fields with border, rounded, padding (p-3)
- Help text below in muted style (text-xs)
- Save button (sticky footer or section-based)

### Common UI Patterns

**Buttons:**
- Primary: font-medium, px-6, py-3, rounded-lg
- Secondary: outlined variant
- Icon buttons: square (h-10 w-10), rounded-md, centered icon
- Disabled state: reduced opacity, cursor-not-allowed

**Badges:**
- Status indicators: pill-shaped (rounded-full), px-3, py-1, text-xs, font-medium
- Types: Active (pulsing), Idle, Error, Learning

**Tables:**
- Alternating row backgrounds for readability
- Sticky header on scroll
- Compact row padding (py-3)
- Right-aligned numeric columns
- Action column (right-most) with icon buttons

**Modals:**
- Centered overlay with backdrop blur
- Max width constraints (max-w-2xl)
- Header with title + close button
- Content area with scrolling if needed
- Footer with action buttons (right-aligned)

**Loading States:**
- Skeleton screens for initial loads
- Spinner overlays for actions
- Progress bars for quantifiable operations
- Shimmer effect for placeholder content

---

## Animations

**Use Sparingly - Functional Only:**
- Sidebar expand/collapse: smooth width transition (transition-all duration-200)
- Live data updates: subtle fade-in for new items
- Status changes: gentle pulse for active states
- No decorative animations, scroll effects, or parallax

---

## Icons

**Library:** Heroicons (via CDN)

**Icon Usage:**
- Navigation items (outline style, 24px)
- Action buttons (outline, 20px)
- Status indicators (solid, 16px)
- Stat card headers (outline, 32px)

**Common Icons Needed:**
- Dashboard: chart-bar
- Console: chat-bubble-left-right
- Scheduler: clock
- Knowledge: book-open
- Logs: document-text
- Settings: cog-6-tooth
- Status: check-circle, exclamation-triangle, information-circle

---

## Page Layouts

**Dashboard (Home View):**
- Stats row (3 cards across desktop)
- Two-column: Live Scraping Monitor (left 2/3) + Activity Timeline (right 1/3)
- Learning Progress section (full width)

**Console View:**
- Full-height split: Input panel (left or stacked top on mobile) + Chat history (right/bottom)

**All Other Views:**
- Standard content container with page title
- Breadcrumb navigation below top bar
- Action buttons in top-right corner
- Content area with appropriate component patterns

---

## Responsive Behavior

**Mobile (<768px):**
- Sidebar becomes slide-out drawer with overlay
- Stack all multi-column layouts to single column
- Stat cards become full-width
- Tables scroll horizontally
- Reduce padding/spacing by 50%

**Tablet (768px-1024px):**
- 2-column grids where appropriate
- Sidebar can remain visible or auto-collapse based on preference

**Desktop (>1024px):**
- Full layout with expanded sidebar
- 3-column grids for cards
- Side-by-side panels for Console view

---

This dashboard prioritizes clarity, efficiency, and real-time monitoring capabilities. Every component serves the functional needs of managing and monitoring the AI learning bot, with consistent patterns that users can quickly learn and navigate confidently.