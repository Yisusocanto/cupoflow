# CupoFlow Brand Usage Guidelines

Visual identity assets for **CupoFlow** based on the finalized **Kinetic Loop** combination mark.

## Concept & Metaphor

The Kinetic Loop pairs two interlocking strokes inside a rounded architectural badge:
- **Outer Cobalt C-Orbit (`#6B9BFF` / `#1D5BF5`):** Represents a reliable, continuously managed booking calendar.
- **Inner Solar Recovery Ribbon (`#FF7838`):** Represents the automated waitlist cascade turning cancelled gaps into filled slots.
- **Confirmation Node (`#F4F1EA`):** Anchors the opening where a recovered booking settles into confirmation.

## File Organization

```text
docs/brand/
├── USAGE.md
├── cupoflow-logo-reveal.html          # Standalone animated SVG stroke draw-on reveal
├── horizontal/
│   ├── cupoflow-horizontal-dark.svg   # Full color for dark surfaces
│   ├── cupoflow-horizontal-light.svg  # Full color for light surfaces
│   ├── cupoflow-horizontal-mono-dark.svg
│   └── cupoflow-horizontal-mono-light.svg
├── vertical/
│   ├── cupoflow-vertical-dark.svg
│   ├── cupoflow-vertical-light.svg
│   ├── cupoflow-vertical-mono-dark.svg
│   └── cupoflow-vertical-mono-light.svg
├── icon/
│   ├── cupoflow-icon-full.svg         # Also exported as docs/logo.svg and apps/web/src/app/icon.svg
│   ├── cupoflow-icon-mono-dark.svg
│   ├── cupoflow-icon-mono-light.svg
│   ├── cupoflow-icon-1024.png         # 1024x1024 transparent-outer rounded badge icon
│   └── cupoflow-avatar-1024.png       # 1024x1024 full-bleed #1D1B18 square for social/Telegram avatars
└── wordmark/
    ├── cupoflow-wordmark-dark.svg
    └── cupoflow-wordmark-light.svg
```

## Official Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| Obsidian Surface | `#1D1B18` | Icon badge fill, dark wordmark text |
| Alabaster Ink | `#F4F1EA` | Light wordmark text, confirmation node |
| Cobalt Accent (Light UI) | `#1D5BF5` | `Flow` wordmark accent on light backgrounds |
| Cobalt Accent (Dark UI) | `#6B9BFF` | Outer C-orbit stroke, `Flow` wordmark accent on dark backgrounds |
| Solar Accent (Dark UI) | `#FF7838` | Inner recovery ribbon stroke |
| Solar Accent (Light UI) | `#E85D1F` | Recovery accents on light surfaces |

## Clear Space & Minimum Sizes

- **Clear space:** Maintain a minimum unobstructed margin equal to **1x** the icon badge height around all lockups (and free of motion debris during reveals).
- **Digital minimum width:** `100px` for horizontal/vertical combination lockups; `16px` for icon-only favicons.
- **Print minimum width:** `1 inch` (`25.4 mm`) for combination lockups.

## Exporting SVG to PNG

```bash
# Inkscape
inkscape docs/brand/horizontal/cupoflow-horizontal-dark.svg --export-filename=cupoflow-dark.png --export-width=1200

# ImageMagick
magick -background none docs/brand/icon/cupoflow-icon-full.svg -resize 512x512 cupoflow-icon-512.png
```

## Web Implementation

```html
<!-- Adaptive GitHub / web hero icon -->
<img src="./docs/logo.svg" alt="CupoFlow logo" height="64" />

<!-- Picture swap for dark and light lockups -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/brand/horizontal/cupoflow-horizontal-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/brand/horizontal/cupoflow-horizontal-light.svg" />
  <img src="./docs/brand/horizontal/cupoflow-horizontal-dark.svg" alt="CupoFlow" height="40" />
</picture>
```

## Animation Specification (`cupoflow-logo-reveal.html`)

- **Technique:** Single-technique **SVG Stroke Draw-On** (`pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset: 1 -> 0`) with clipped wordmark entrance.
- **Duration:** `1.6s` total envelope (`<= 2.5s`), ending on the exact static horizontal lockup geometry.
  - `0.00s - 0.85s`: Outer Cobalt C-orbit draws (`cubic-bezier(0.65, 0, 0.35, 1)`).
  - `0.38s - 1.08s`: Inner Solar recovery ribbon draws (`cubic-bezier(0.65, 0, 0.35, 1)`).
  - `0.98s - 1.24s`: Confirmation node settles (`scale 0 -> 1.04 -> 1`).
  - `0.80s - 1.45s`: `CupoFlow` wordmark slides cleanly out of its clip region (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Accessibility:** Honors `@media (prefers-reduced-motion: reduce)` by disabling all animations and rendering the settled final mark immediately.
- **Deterministic preview:** Supports `?t=<seconds>` (`0` to `1.6`) to freeze any exact frame and `?theme=light` / `?theme=dark` to toggle surfaces.

## Incorrect Usage

Do not:
- Stretch, skew, rotate, or apply non-uniform scaling to the mark.
- Recolor the outer orbit, recovery ribbon, or confirmation node outside the official palette.
- Apply drop shadows, neon glows, or busy background textures inside the clear space.
- Mix multiple competing animation techniques on the same mark reveal.
