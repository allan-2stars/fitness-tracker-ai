# DESIGN.md — Fitness-Pega Design System

## Design Philosophy

Fitness-Pega follows a clean, motivational fitness aesthetic inspired by Centr and Trainerize. The design uses a white canvas with a vibrant teal-green accent (#10b981) as the single brand voltage — used sparingly on CTAs, streak indicators, and progress bars. Dark mode is supported for evening workout sessions.

---

## Colors

### Brand
- **Primary** (`brand.500` — #10b981): Main CTA backgrounds, streak flame, progress bars, active nav
- **Primary Hover** (`brand.600` — #059669): Button press states, link hover
- **Primary Light** (`brand.100` — #d1fae5): Badge backgrounds, selected states
- **Primary Dark** (`brand.800` — #065f46): Dark mode accent

### Surfaces
- **Canvas** (`canvas` — #ffffff / dark:#0f172a): Default page background
- **Surface** (`surface` — #f8fafc / dark:#1e293b): Card backgrounds, secondary surfaces
- **Surface Strong** (`surface-strong` — #f1f5f9 / dark:#334155): Input backgrounds, hover states

### Text
- **Ink** (`ink` — #1e293b / dark:#f1f5f9): Primary text on all surfaces
- **Muted** (`muted` — #64748b / dark:#94a3b8): Secondary text, placeholders, captions
- **On Primary** (`#ffffff`): Text on brand-colored backgrounds

### Borders
- **Hairline** (`hairline` — #e2e8f0 / dark:#475569): 1px borders on cards, inputs, dividers

### Semantic
- **Success**: brand.500 (#10b981) — workout complete, streak active
- **Warning**: #f59e0b — missed workout, approaching deadline
- **Error**: #ef4444 — validation errors, failed actions
- **Rest Day**: #8b5cf6 — purple for planned rest/active recovery

---

## Typography

Font: **Inter** (variable) with **JetBrains Mono** for timer digits and data.

| Token | Size | Weight | Line Height | Use |
|---|---|---|---|---|
| `display-xl` | 28px | 700 | 1.3 | Homepage hero number (streak count) |
| `display-lg` | 24px | 700 | 1.3 | Page titles |
| `display-md` | 20px | 600 | 1.35 | Section headers |
| `title-md` | 16px | 600 | 1.4 | Card titles, button labels |
| `title-sm` | 14px | 600 | 1.4 | Sub-section labels |
| `body-md` | 16px | 400 | 1.5 | Running text, descriptions |
| `body-sm` | 14px | 400 | 1.5 | Meta text, list items |
| `caption` | 13px | 400 | 1.4 | Help text, timestamps |
| `badge` | 11px | 600 | 1.3 | Achievement badges, tags |

---

## Spacing

Base unit: 4px

| Token | Value | Use |
|---|---|---|
| `xxs` | 2px | Icon offsets |
| `xs` | 4px | Tight padding |
| `sm` | 8px | Card internal gutters |
| `md` | 12px | List spacing |
| `base` | 16px | Standard padding, card gaps |
| `lg` | 24px | Section padding |
| `xl` | 32px | Large section padding |
| `xxl` | 48px | Page-level spacing |
| `section` | 64px | Hero sections |

---

## Border Radius

| Token | Value | Use |
|---|---|---|
| `xs` | 4px | Checkbox, small badges |
| `sm` | 8px | Buttons, inputs |
| `md` | 14px | Cards, modals |
| `lg` | 20px | Large cards |
| `xl` | 32px | Hero sections, onboarding cards |
| `full` | 9999px | Pills, avatars, timer button, profile switcher |

---

## Elevation

Single shadow tier (matching Airbnb-style restraint):

- **Card** (`shadow-card`): `0 0 0 1px rgba(0,0,0,0.02), 0 2px 6px rgba(0,0,0,0.04), 0 4px 8px rgba(0,0,0,0.06)` — default cards
- **Raised** (`shadow-raised`): `0 0 0 1px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.08), 0 8px 16px rgba(0,0,0,0.04)` — modals, popovers, timer overlay

---

## Key Components

### Profile Switcher
- Pill shape (`rounded-full`)
- Avatar + name + dropdown arrow
- Always visible in top-nav
- Tap opens sheet with family member list
- Current profile has brand border + checkmark

### Timer Overlay
- Full-screen dark overlay during workout
- Large monospace digits (JetBrains Mono, tabular-nums)
- Circular progress ring around timer
- Pause / Resume / Skip buttons
- Color transitions: green (active) → amber (last 10s) → red (time up)

### Exercise Card
- Rounded card (`rounded-md`, 14px)
- Exercise GIF/image on left (or top on mobile)
- Name, target sets×reps, description
- Checkbox or tap-to-complete
- Swipe to skip

### Streak Display
- Flame icon with current streak number
- `display-xl` (28px/700) for the number
- Golden-amber color when active, gray when at 0
- "Personal best: X days" caption below

### Leaderboard Card
- Ranked list of family members
- Avatar, name, weekly points
- Progress bar showing % of plan completed
- Current user highlighted with brand background

### Progress Chart
- Recharts `LineChart` for weight/measurement trends
- Recharts `BarChart` for weekly workout frequency
- Brand-colored data, muted gridlines, rounded bars

---

## Layout

### Desktop (> 744px)
- Top nav bar with profile switcher
- Single-column centered content (max-w-lg or max-w-2xl)
- Cards in 2-column grids where appropriate

### Mobile (< 744px)
- Top nav collapses to brand + profile switcher
- Bottom tab nav: Home, Workout, Progress, Nutrition, Settings
- Single column, full-width cards
- Safe area padding for notched devices

### PWA
- Standalone display mode (no browser chrome)
- Safe area insets respected
- Pull-to-refresh on workout and progress screens
- Splash screen with brand logo

---

## Animations

- `fade-in`: 0.3s ease-out — for page transitions
- `slide-up`: 0.3s ease-out — for bottom sheets and modals
- `scale-in`: 0.2s ease-out — for badge unlocks and achievement popups
- `pulse-soft`: 2s infinite — for active timer state

---

## Dark Mode

Enabled via `class` strategy on `<html>`:
- Body background → `#0f172a` (slate-900)
- Surface cards → `#1e293b` (slate-800)
- Ink text → `#f1f5f9` (slate-100)
- Brand colors shift to 400/300 for better contrast on dark
- Timer overlay stays dark in both modes
