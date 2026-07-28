# AI Chess Admin Panel - Design System

Source of truth: `frontend/src/styles/index.css` (CSS custom properties) plus the
per-page `*.module.css` files. This document describes what is actually
implemented, not an aspirational target — keep it in sync when the tokens change.

## Color Palette

Defined as CSS custom properties on `:root` in `frontend/src/styles/index.css`.

- **`--obsidian`**: `#1A1A1D` - Primary dark (backgrounds, primary text)
- **`--pearl`**: `#E8E8E8` - Primary light (page background, borders on dark surfaces)
- **`--bronze`**: `#C5A572` - Primary accent (buttons, active nav, focus ring, highlights)
- **`--crimson`**: `#8B0000` - Error / danger / destructive actions
- **`--forest`**: `#2D5F3F` - Success / healthy status
- **`--graphite`**: `#4A4A4F` - Borders, secondary text, dark chess squares
- **`--white`**: `#FFFFFF` - Card and input backgrounds

There is no separate gray scale — `--graphite` and `--pearl` cover secondary
text and light-surface/border roles respectively.

## Typography

### Font Stack
```css
--font-display: 'Inter', -apple-system, system-ui, sans-serif;
--font-body: 'Inter', -apple-system, system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'Courier New', monospace;
```
Inter and JetBrains Mono are loaded via Google Fonts in `styles/index.css`.
Mono is used for numeric/stat values (ratings, move lists, page counters) to
give them a data-table feel distinct from body copy.

### Type Scale
Set per-element rather than a fixed named scale:
- `h1`: 2rem (32px), weight 600 — page titles
- `h2`: 1.5rem (24px), weight 600 — section/card headers
- `h3`: 1.25rem (20px), weight 600
- `h4`: 1.125rem (18px), weight 600
- Body default: 15px (`body` font-size in `styles/index.css`), line-height 1.6
- Small/meta text: 0.75–0.875rem, often uppercase with `letter-spacing: 0.05em`
  for labels (form labels, table headers, role badges)

### Font Weights
Regular (400), Medium (500), Semibold (600, used for nearly all headings and
emphasis) — Light and Bold are not used in the current UI.

## Spacing System

CSS custom properties, not strictly base-8 (values below are as defined):
- `--space-xs`: 0.5rem (8px)
- `--space-sm`: 0.75rem (12px)
- `--space-md`: 1rem (16px)
- `--space-lg`: 1.5rem (24px)
- `--space-xl`: 2rem (32px)
- `--space-2xl`: 3rem (48px)

## Layout Tokens

- `--sidebar-width`: 240px
- `--header-height`: 60px

## Visual Style: Sharp, Bordered Surfaces

The implemented look is deliberately architectural, not soft/elevated:

- **Cards/panels**: white background, `1px solid var(--graphite)` border,
  **no border-radius** (square corners throughout admin pages), padding `lg`–`xl`.
- **Buttons**: square corners, solid `--bronze` fill for primary actions,
  transparent + `--graphite` border for secondary, `--crimson` for danger.
  Hover states darken/shift background, no shadow lift.
- **Inputs**: white background, `1px solid var(--graphite)` border, focus
  state switches border color to `--bronze`.

Exception: the chess board and in-game UI (`components/chess/`, `pages/Play.*`)
use rounded corners and soft shadows intentionally, since that surface reads
better with depth (piece pop, promotion dialog, move highlights). Keep that
distinction — don't round the admin panel to match, and don't square off the
game UI.

## Breakpoints

Only one breakpoint is implemented in practice:
```css
@media (max-width: 768px) { ... }
```
Below 768px, the admin sidebar collapses into a horizontally-scrollable top
tab bar (`AdminLayout.module.css`); above it, sidebar navigation is fixed.
There is no separate tablet-specific layout — the same rules apply from
768px up to desktop widths.

## Component Patterns

### Buttons
- **Primary**: `--bronze` background, white text, uppercase label with
  `letter-spacing`, hover darkens to `#B89658`
- **Secondary**: transparent background, `--graphite` border, `--obsidian` text
- **Danger**: `--crimson` background, white text
- Icon-only action buttons (table row actions): square, bordered, hover fills
  with `--bronze` (or `--crimson` for destructive)

### Cards
- White background, `1px solid var(--graphite)`, square corners, padding `lg`

### Forms
- Label: `--obsidian`, weight 500, uppercase, small size
- Input: white background, `--graphite` border, `--obsidian` text
- Focus: border switches to `--bronze`
- Error: `--crimson` left border + text on a tinted background block

### Tables
- Header: `--pearl` background, uppercase small labels
- Row hover: light tint
- Border: `--graphite`

## Icon System

Uses `lucide-react`. Sizes are chosen per context rather than a fixed scale:
20px for primary sidebar nav, 18px for secondary/inline actions (logout,
resign), 16px for dense table row actions. Stroke width is the Lucide default.

## Responsive Behavior

### Mobile / narrow (< 768px)
- Sidebar → horizontally scrollable top tab bar
- Stat/card grids collapse to a single column
- Forms remain single-column (they already were)

### Desktop (≥ 768px)
- Fixed sidebar navigation (240px)
- Multi-column grid layouts for stat cards and lobby cards

## Accessibility

- Focus-visible outline uses `--bronze` at 2px with 2px offset, applied
  globally in `styles/index.css`
- Reduced-motion is respected globally (`prefers-reduced-motion`)
- Form inputs use associated `<label>` elements with matching `htmlFor`/`id`
