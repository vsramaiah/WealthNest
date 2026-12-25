# WealthNest — Brand & Logo Guidelines

A single reference for WealthNest's brand identity, logo specifications, color codes, typography, and icon assets.

---

## 1. Brand Identity

| Field | Value |
| --- | --- |
| **App Name** | WealthNest |
| **Tagline** | `Track. Invest. Grow.` |
| **Built By** | VISIRA |
| **Brand Tone** | Calm, private, trustworthy, clear, local-first |
| **Visual Style** | Soft mint surfaces, crisp white rounded cards, dark slate hero contrast, emerald primary actions, warm amber highlights |

---

## 2. Logo & App Icons

### Master Artwork
- **File:** `wealthnest-logo.png` (`1024 × 1024 px`, PNG with transparent outer corners)
- **Shape:** Borderless pure-white (`#FFFFFF`) smooth squircle (superellipse `n = 4.2`)
- **Mark:** Flowing 4-segment ribbon **W** centered inside the squircle

### Ribbon-W Segment Colors
| Segment (left → right) | Color | Hex |
| --- | --- | --- |
| Outer Left | Dark Slate | `#232B38` |
| Inner Left Peak | Amber | `#FF9500` |
| Inner Right Fold | Emerald | `#00B86B` |
| Outer Right | Bright Green | `#38D456` |

### In-App Logo Tile Frame
Because app headers and Settings cards are pure white, CSS wraps the logo in a single subtle squircle tile:
- **Header & Settings → About:** `40 × 40 px`, `border-radius: 12px`, `border: 1px solid #D4E2DD`, `background: #FFFFFF`, `box-shadow: 0 2px 6px rgba(35, 43, 56, 0.06)`
- **Welcome Screen:** `96 × 96 px`, `border-radius: 28px`, subtle emerald glow halo behind
- **Unlock Screen:** `72 × 72 px`, `border-radius: 20px`, subtle emerald glow halo behind

### Generated Icon Files
All derived automatically from `wealthnest-logo.png` using `scripts/generate-icons.ps1`:

| File | Size | Purpose |
| --- | --- | --- |
| `wealthnest-logo.png` | `1024 × 1024` | Master logo artwork |
| `pwa-512.png` | `512 × 512` | Android PWA install / splash icon |
| `pwa-192.png` | `192 × 192` | Android PWA home screen icon |
| `apple-touch-icon.png` | `180 × 180` | iOS Home Screen icon |
| `favicon.svg` | Vector wrapper (64px PNG) | Modern browser tab icon |
| `favicon.ico` | `16`, `32`, `48` | Legacy browser tab icon |

### Logo Usage Rules
- **Do** keep clear breathing room around the **W** and preserve the original proportions.
- **Do** use the pure-white squircle frame when placing the logo on white backgrounds.
- **Do not** stretch, skew, rotate, add harsh outlines, or recolor individual ribbon segments.

---

## 3. Color Palette

All core semantic tokens live in `css/tokens.css`.

### Core Brand & UI Colors
| Token | Role | Hex |
| --- | --- | --- |
| `--color-brand` | Primary emerald (buttons, active tab, selected date) | `#00B86B` |
| `--color-brand-deep` | Hover/pressed emerald, positive gains, links | `#007A47` |
| `--color-brand-bright` | Highlight green (logo accent) | `#38D456` |
| `--color-accent` | Warm amber (center **+ Add** button, next due highlight) | `#FF9500` |
| `--color-info` | Info / income accents | `#00B2FF` |
| `--color-positive-amount` | Incoming / positive transaction text | `#34C759` |
| `--color-danger` | Errors, destructive actions, overdue | `#BA1A1A` |
| `--color-negative` | Withdrawals / sell / debit text | `#E11D48` |

### Surfaces, Text & Borders
| Token | Role | Hex |
| --- | --- | --- |
| `--color-white` | Cards, header, active dialogs | `#FFFFFF` |
| `--color-surface` | Main app background, inputs | `#F2F8F6` |
| `--color-surface-muted` | Subtle headers, icon tiles, pills | `#EDF7F5` |
| `--color-border` | Card borders, dividers, input outlines | `#D4E2DD` |
| `--color-ink` | Primary text, hero card background | `#232B38` |
| `--color-muted` | Secondary text, labels, subtitles | `#464555` |

### Soft Status Tints
| Token | Role | Hex | Text Color |
| --- | --- | --- | --- |
| `--color-accent-container` | Upcoming due pills, Duplicate button, Maturity badge | `#FFF4E5` | `#B45309` / `#B26000` |
| `--color-danger-container` | Overdue pills, Delete/Clear/Withdrawal tints | `#FCE2E2` | `#BA1A1A` |
| `--success-container` | Success highlights | `#BFFFDA` | `#007A47` |

### Asset Group Colors (Home Bar, Portfolio Donut & Add Sections)
| Asset Group | Color Name | Hex |
| --- | --- | --- |
| **Market** | Emerald | `#00B86B` |
| **Fixed Income** | Sky Blue | `#0284C7` |
| **Real Assets** | Indigo | `#4F46E5` |
| **Insurance** | Amber | `#FF9500` |

### Category Icon Badge Colors
Defined in `js/app.js` (`categoryData`):

| Category | Background | Icon Color |
| --- | --- | --- |
| Stocks | `#00B8F4` | `#FFFFFF` |
| Mutual Fund | `#4F46E5` | `#FFFFFF` |
| Crypto | `#F7931A` | `#FFFFFF` |
| Recurring Deposit | `#00C4B4` | `#FFFFFF` |
| Fixed Deposit | `#00B2FF` | `#FFFFFF` |
| PPF | `linear-gradient(135deg, #6EE74E, #34C759)` | `#FFFFFF` |
| EPFO | `#B455F5` | `#FFFFFF` |
| NPS | `#00B86B` | `#FFFFFF` |
| Bonds | `#FF9500` | `#FFFFFF` |
| Gold / Silver | `#2C3440` | `#FF9500` |
| Real Estate | `#38D456` | `#FFFFFF` |
| LIC | `#E11D48` | `#FFFFFF` |

---

## 4. Typography

Both fonts are bundled locally in `fonts/` for offline reliability.

| Token | Font Family | File | Weights | Used For |
| --- | --- | --- | --- | --- |
| `--font-ui` | **Instrument Sans** | `InstrumentSans-Variable.ttf` | `400–700` | Body copy, labels, subtitles, buttons, tabs, text fields |
| `--font-display` | **Alata** | `Alata-Regular.ttf` | `400` only | Headings (`h1`, `h2`, `h3`) |
| `--font-financial` | **Alata** | `Alata-Regular.ttf` | `400` only | All numbers, `₹` amounts, percentages, dates, numeric/date inputs (`tabular-nums`) |

> **Important:** Because `Alata` only ships in weight `400`, avoid setting `font-weight: 600` or `700` on Alata elements to prevent synthetic bolding.

---

## 5. UI Shape & Motion Defaults

- **Cards:** `border-radius: 20px`, `1px solid #D4E2DD`
- **Inputs & Selects:** `border-radius: 12px–16px`, emerald focus ring `rgba(0, 184, 107, 0.16)`, custom chevron inset `12px` from right edge
- **Pills & Primary Buttons:** `border-radius: 9999px`
- **Icons:** All UI icons live in `js/icons.js` and render via `icon(name)`
- **Motion:** Subtle `transform` / `opacity` animations (`140–220ms cubic-bezier(0.22, 1, 0.36, 1)`), automatically disabled when `prefers-reduced-motion: reduce` is enabled

---

## 6. PWA & Browser Metadata

- **Theme color:** `#00B86B` (`manifest.webmanifest`, `index.html`, `wealthnest-app.html`)
- **Background color:** `#F2F8F6` (`manifest.webmanifest`)
- **Display mode:** `standalone`
