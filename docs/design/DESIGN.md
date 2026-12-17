---
name: VivahOS — Executive Wedding Operating System
colors:
  canvas-sand: '#EBE0D6'
  surface-ivory: '#F5EFEA'
  surface-white: '#FFFFFF'
  surface-subtle: '#EFE7DE'
  sidebar-black: '#0E0E0E'
  border-hairline: '#E4D9CE'
  ink-primary: '#141414'
  ink-secondary: '#6B6560'
  ink-inverse: '#FFFFFF'
  ink-inverse-muted: '#A3A3A3'
  brand-coral: '#E85D2F'
  brand-coral-hover: '#D04E22'
  kpi-lavender: '#B88CE2'
  kpi-coral: '#E5734E'
  kpi-sky: '#6CA6D9'
  kpi-marigold: '#E8B759'
  status-success-bg: '#D9F2E1'
  status-success-text: '#1E7E45'
  status-warning-bg: '#FDEECC'
  status-warning-text: '#B4690E'
  status-danger-bg: '#FCE0E0'
  status-danger-banner: '#FEF2F2'
  status-danger-text: '#C93B3B'
  status-danger-border: '#DC2626'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.03em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-kpi:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-kpi-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  amount-lg:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  amount-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  table-data:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 18px
  badge-label:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  input: 8px
  subpanel: 12px
  alert: 14px
  card: 20px
  auth-card: 24px
  pill: 9999px
spacing:
  gutter: 1.25rem
  gutter-mobile: 0.75rem
  margin: 1.75rem
  margin-mobile: 1rem
  card-padding: 1.5rem
---

## Brand & Style
VivahOS is a high-precision, executive SaaS Wedding Operating System built for Indian wedding hosts, ceremony managers, and guests. Moving away from ornamental event templates, it pairs calm operational clarity with warm earthen surfaces.

Key stylistic pillars:
- **Calm Mastery:** Dense logistics (vendor schedules, guest lists, ceremony timelines, budget tracking) presented with generous breathing room and zero visual clutter.
- **Warm Executive Minimalism:** Grounded Warm Sand canvas (`#EBE0D6`) paired with Soft Warm Ivory cards (`#F5EFEA`), architectural Jet Black (`#0E0E0E`) navigation, and Festive Coral-Orange (`#E85D2F`) focal accents.
- **Shared Brand Mark:** Use the interlocking circular ring emblem from `03_admin_dashboard` across all pages as a single shared `<VivahOSLogo />` component (`Vivah` in `#FFFFFF`, `OS` in `#E85D2F`).

## Colors
- **Canvas & Surfaces:**
  - Outer Canvas Background: `#EBE0D6` (Warm Sand)
  - Cards & Panels: `#F5EFEA` (Soft Warm Ivory)
  - Nested Sub-Panels & Interactive Pills: `#FFFFFF` (Pure White) with `1px solid #E4D9CE`
  - Left Sidebar & Auth Brand Panel: `#0E0E0E` (Jet Black)
  - Hairline Borders & Dividers: `#E4D9CE`
- **Typography & Ink:**
  - Primary Ink: `#141414` (Obsidian)
  - Secondary Ink: `#6B6560` (Warm Taupe)
  - Inverted Primary: `#FFFFFF` | Inverted Muted: `#A3A3A3`
- **Brand & KPI Accents:**
  - Primary Accent: `#E85D2F` (Festive Coral-Orange, hover `#D04E22`)
  - KPI Icon Badges (soft circular tints): Lavender `#B88CE2`, Warm Coral `#E5734E`, Sky Blue `#6CA6D9`, Marigold `#E8B759`
- **Semantic Status Indicators:**
  - *Completed / Paid / Attending / Live:* Fill `#D9F2E1`, Text `#1E7E45`
  - *Upcoming / Pending:* Fill `#FDEECC`, Text `#B4690E`
  - *Overdue / Canceled / Over-Budget Alert:* Fill `#FCE0E0`, Text `#C93B3B` (Alert banner fill `#FEF2F2`, border `1px solid #DC2626`)

## Typography
- **Headings & KPI Figures (`Plus Jakarta Sans`):** Used for screen titles, card headings, ceremony titles, and primary KPI numbers.
- **Data, Currency & UI Controls (`Inter`):** Used for tables, form fields, buttons, status pills, and all INR (`₹`) amounts with `tabular-nums` enabled.
- **Time & Currency Standard:** All displayed dates/times convert API UTC timestamps to IST (`Asia/Kolkata`); all currency values use Indian numbering format (`₹25,00,000`).

## Layout, Elevation & Responsive Rules
- **App Shell (Admin & Manager):** Fixed `236px` `#0E0E0E` desktop sidebar + fluid `#EBE0D6` main canvas. Tablet (`768px–1279px`) collapses to a `64px` icon rail; Mobile (`< 768px`) uses a slide-over drawer and single-column stack.
- **Responsive Implementation Note:** Never hardcode Stitch's `1440px x 900px` preview dimensions or `overflow-hidden` on `<body>`. Always build fluid responsive containers (`min-h-screen w-full`).
- **Flat Tonal Layering:** Avoid heavy drop shadows. Separate layers using surface contrast (`#EBE0D6` -> `#F5EFEA` -> `#FFFFFF`) and `1px solid #E4D9CE` borders. Modals use a `rgba(14, 14, 14, 0.48)` backdrop with `backdrop-blur-sm`.

## Components & Coding Standards
- **Cards & KPI Modules:** `#F5EFEA` fill, `20px` radius, `24px` padding, `1px solid #E4D9CE`. Always apply `whitespace-nowrap` on primary KPI numerals so values never collide with sub-captions, and keep KPI icon badge placement consistent across all pages.
- **Buttons & Pills:** Full pill radius (`rounded-full`). Secondary pill: `#FFFFFF` fill, `1px solid #E4D9CE`, `#141414` text. Primary CTA pill: `#E85D2F` fill, `#FFFFFF` text.
- **Form Inputs & Selectors:** `#FFFFFF` fill, `8px` radius, `44px` height, `1px solid #E4D9CE`, focus border `1.5px solid #E85D2F`.
- **Executive Alert Strip (Over-Budget Banner):** Single-line flex bar (`#FEF2F2` fill, `1px solid #DC2626`, `14px` radius, `12px 16px` padding) with `#C93B3B` text and right-aligned white pill CTA.
- **Ledger & Schedule Tables:** Transparent header row sitting directly on the `#F5EFEA` card (`12px` uppercase `#6B6560` labels), separated from rows by `1px solid #E4D9CE` hairline dividers. Right-align currency columns with `tabular-nums`.