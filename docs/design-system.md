# The Almazz design system

The brief said *premium feel, $0 budget, unmistakably Almazz*. This note
records the visual decisions, the tokens that encode them, and the rules that
keep new screens on-brand. Source of truth: `src/app/globals.css` (tokens),
`src/components/brand/` (marks), `src/components/ui/` (kit).

## 1. Where it comes from

Everything derives from the Almazz brand book:

- **Blue `#1860C6`** — knowledge, trust. → the `brand` scale.
- **Orange `#F49505`** — growth, energy, the swoosh. → the `accent` scale.
- **The "A" mark** — a peak with a diamond cut out (*almaz* = diamond).
- **The zigzag** — alternating blue/orange triangles, the book's graphic device.
- **Poppins** — the book's sanctioned web/secondary face (p.12), self-hosted
  as woff2 (400/500/600/700) because the app must not depend on third-party
  font CDNs. Geometric, rounded, multilingual (Latin for EN/UZ) — it reads
  "modern academy", not "default sans".

## 2. Color system

Two full scales were built around the exact brand hexes (the brand values sit
at `brand-600` and `accent-500`), so tints/shades are designed, not improvised:

```
brand   50 → 950   #f0f5fd … #1860c6(600) … #0a2347
accent  50 → 900   #fff8eb … #f49505(500) … #78380d
```

Neutrals are **blue-tinted, never gray**, which is half the premium feel:

| Token | Value | Use |
|---|---|---|
| `ink` | `#0e2a52` | headings, primary text — deep navy, not black |
| `ink-soft` | `#4a5d80` | body/secondary text |
| `ink-faint` | `#8294b3` | metadata, labels |
| `surface` | `#f5f8fd` | app background — a whisper of blue |
| `line` | `#e3eaf6` | borders, dividers |

**Usage ratio ≈ 80 / 15 / 5.** Calm blue-tinted neutrals dominate; brand blue
carries identity (sidebar, primary actions, covers); **orange is rationed** —
active-nav bar, CTAs, band highlights, the swoosh. Orange everywhere would be
a bazaar; orange in the right five places is a brand.

Text contrast: `ink` on `surface`/white and white on `brand-600+` both clear
WCAG AA.

## 3. Type

Poppins for everything, weighted not sized where possible:

- Display/H1: semibold, tight tracking, `leading-[1.08]`
- Section titles: semibold, `tracking-tight`
- Body: regular, `leading-relaxed`, `ink-soft`
- **Eyebrows** — the signature label style: `text-xs font-semibold uppercase
  tracking-[0.22em]` in `brand-600` or `accent-600`. They top nearly every
  section and instantly read "Almazz".
- Numbers (scores, stats): `tabular-nums`.

## 4. Shape, depth, surfaces

- Radii: cards `1rem` (`radius-card`), fields/buttons `0.625rem`
  (`radius-field`). Rounded but not bubbly.
- Shadows are **navy-tinted**, soft and low (`shadow-card`, `shadow-card-lg`)
  — gray shadows on blue surfaces look dirty; tinted ones look lit.
- Hero/cover surfaces use `brand-900` with the `TriangleField` confetti and a
  `ZigzagStrip` edge — the "deep blue stage" recurring across login, course
  covers, the student hero and the landing vignette.

## 5. Signature elements (the "unmistakably Almazz" layer)

1. **BandDiamond** — IELTS scores render inside a 45°-rotated square: a
   diamond, echoing the cutout in the "A". Tones: `brand`, `accent`,
   `outline`, `muted` (placeholder). Anywhere a band score appears, it
   appears as a diamond.
2. **ZigzagStrip** — the brand triangles as an SVG border for footers,
   sidebars, hero edges. Decorative only (`aria-hidden`).
3. **TriangleField** — scattered low-opacity triangles for dark covers.
4. **Rotated-diamond icon chips** — stat cards and skill cards mount their
   icon in a diamond-rotated tile (icon counter-rotated), tying ordinary UI
   back to the mark.
5. **The lockup** — `AlmazzLogo` rebuilt as inline SVG from the book (A-peak
   + orange swoosh over "lmazz"); variants `color / on-blue / mono-*`.

## 6. Component kit

A deliberately lean, hand-rolled kit (CVA + Tailwind, no stock shadcn theme):
`Button` (primary/accent/secondary/ghost/danger × sm/md/lg, `active:scale`
press), `Card`, `Input/Textarea/Select/Label` (white fields on tinted
surface, `brand-400` focus ring), `Badge` (7 tones for statuses/roles),
`Alert`, `Skeleton`, `EmptyState` (every empty list teaches the next action),
plus app-level `PageHeader`, `StatCard`, `AppShell`.

**Forms**: labels above fields, Zod errors inline below in red-600 text,
pending states on submit buttons, toasts (sonner) for fire-and-forget
confirmations.

## 7. The shell

Desktop: a `260px` fixed sidebar in `brand-900` — white logo, role-filtered
nav where the active item gets a **left orange bar** + `white/10` fill,
initials avatar + sign-out at the bottom, zigzag edge. Content scrolls on
`surface` with a `max-w-6xl` column. Mobile: top bar + slide-over drawer
(same nav), generous tap targets. Web-first responsive: dashboards collapse
from 3–4 column grids to single column; tables become stacked cards.

## 8. Motion

Two animations total: `fade-up` (0.45s, custom ease) for page/card entrances
— lists stagger by ~60ms via inline `animation-delay` — and `fade-in` for
overlays; plus the button press scale. Nothing loops, nothing bounces.
`prefers-reduced-motion` collapses all of it to zero via a global kill-switch
in `globals.css`.

## 9. Voice

Interface copy is short, concrete, warm-professional ("Sign in to your
academy", "Ask your teacher for access"). Uzbek appears where it carries
meaning — the motto *Bilim orqali porlash* — while the UI stays English (per
spec; i18n is a later phase). Empty states explain *what will appear here and
who makes it appear*, honestly ("submission workspace ships next phase").

## 10. Rules for new screens (Phase 3+)

1. Open with a `PageHeader` (eyebrow optional but encouraged).
2. Band scores → `BandDiamond`. Never a bare number.
3. Orange = one focal action or highlight per view, max.
4. New status → `Badge` tone, not a new color.
5. Dark covers get `TriangleField`; long pages may end with a zigzag.
6. Every list ships its `EmptyState`.
7. No new fonts, no pure grays, no untinted shadows.
8. Animate entrances only; respect the reduced-motion kill-switch (it's
   automatic if you use the `animate-*` utilities).
