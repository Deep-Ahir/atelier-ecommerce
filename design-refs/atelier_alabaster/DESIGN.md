---
name: Atelier Alabaster
colors:
  surface: '#faf9f6'
  surface-dim: '#dbdad7'
  surface-bright: '#faf9f6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f3f1'
  surface-container: '#efeeeb'
  surface-container-high: '#e9e8e5'
  surface-container-highest: '#e3e2e0'
  on-surface: '#1a1c1a'
  on-surface-variant: '#444748'
  inverse-surface: '#2f312f'
  inverse-on-surface: '#f2f1ee'
  outline: '#747878'
  outline-variant: '#c4c7c7'
  surface-tint: '#5f5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1c1b1b'
  on-primary-container: '#858383'
  inverse-primary: '#c8c6c5'
  secondary: '#5e5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e1dfdf'
  on-secondary-container: '#626262'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1d1c17'
  on-tertiary-container: '#87837d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e5e2e1'
  primary-fixed-dim: '#c8c6c5'
  on-primary-fixed: '#1c1b1b'
  on-primary-fixed-variant: '#474746'
  secondary-fixed: '#e4e2e2'
  secondary-fixed-dim: '#c7c6c6'
  on-secondary-fixed: '#1b1c1c'
  on-secondary-fixed-variant: '#464747'
  tertiary-fixed: '#e7e2da'
  tertiary-fixed-dim: '#cac6be'
  on-tertiary-fixed: '#1d1c17'
  on-tertiary-fixed-variant: '#494741'
  background: '#faf9f6'
  on-background: '#1a1c1a'
  surface-variant: '#e3e2e0'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 56px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 40px
    fontWeight: '400'
    lineHeight: 48px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: 0em
  headline-sm:
    fontFamily: Playfair Display
    fontSize: 24px
    fontWeight: '400'
    lineHeight: 32px
    letterSpacing: 0em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: 0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.14em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.18em
  caption:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '400'
    lineHeight: 14px
    letterSpacing: 0.08em
spacing:
  gutter: 1.5rem
  gutter-mobile: 0.75rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 2rem
  space-xl: 4rem
---

## Brand & Style

This design system establishes an architectural, gallery-grade digital atelier for luxury fashion. Drawing inspiration from modern monasticism and high-fashion editorial print layouts, the interface behaves as a quiet pedestal for garments, imagery, and silhouette. 

The aesthetic is ultra-minimalist, austere, and disciplined. Visual noise is eliminated to evoke restraint, deliberate craftsmanship, and quiet confidence. Interactions prioritize silent fluidity over theatrical micro-animations, while structured grids and expansive negative space instill an ambiance of exclusivity.

## Colors

The palette revolves around warm, organic neutrals calibrated for high-end retail:

- **Primary Canvas (`#FAF9F6`)**: Warm Alabaster providing an authentic, museum-paper background that avoids the clinical harshness of digital white.
- **Surface / Containers (`#FFFFFF`)**: Pure White reserved strictly for elevated structural planes, product image backdrops, and modal surfaces.
- **Text & Structure (`#1A1A1A`)**: Deep Charcoal / Espresso used for authoritative typographic hierarchy, structural icons, and solid CTA buttons.
- **Secondary Text (`#666666`)**: Muted Charcoal for secondary metadata, specs, colorway naming, and sub-navigation.
- **Architectural Lines (`#E5E0D8`)**: Subtle Sand/Beige hairline borders that structure content without high-contrast visual fragmentation.

## Typography

The type system juxtaposes an expressive, high-contrast transitional serif (`Playfair Display`) with an uncompromising, modernist sans-serif (`Inter`).

- **Display & Headlines**: Rendered in `Playfair Display` regular weight, echoing literary mastheads and couture campaign titles.
- **Labels & Navigation**: Set in uppercase `Inter` with wide tracking (`0.14em` to `0.18em`) for category bars, technical attributes, and breadcrumbs.
- **Body & Numerical Values**: Displayed in `Inter` with precise tabular lining for prices, sizing specifications, and inventory markers.

## Layout & Spacing

The layout philosophy follows a rigid 12-column architectural grid on desktop, scaling to 6 columns on tablet and 2 columns on mobile. 

- **Outer Margins**: Expansive `3rem` margins on viewports over 1024px, tightening to `1.25rem` on mobile to preserve screen economy.
- **Column Division**: Visual separation is established via intentional white space and hairline structural dividers rather than heavy fill containers.
- **Asymmetric Pacing**: Lookbooks and product detail screens utilize deliberate offsets, interspersing full-width bleed imagery with dual-column detail crops to mirror high-fashion print editorial rhythm.

## Elevation & Depth

This design system completely forbids cast drop shadows, blurred ambient halos, and skeuomorphic bevels. Visual depth is engineered purely through planar layering and line work:

- **Depth Zero**: Flat plane logic. Modals, flyouts, and drawers slide over content using solid `#FFFFFF` or `#FAF9F6` backgrounds framed by a continuous `1px solid #E5E0D8` border.
- **Overlays**: Translucent black modal backdrops are calibrated to an understated 20% opacity (`rgba(26, 26, 26, 0.20)`), retaining the silhouette of underlying layout structures without heavy occlusion.
- **Focus & States**: Interactive elevations occur strictly via line transitions, opacity shifts (from 100% to 70%), or inverse color blocks.

## Shapes

The shape language is strictly architectural and non-rounded (`0px` radius throughout). Every card, button, input field, modal, and drawer terminates in precise right angles.

This structural sharpness reinforces high-end editorial tension and aligns with physical retail flagship architecture, rejecting consumer software soft-rounding.

## Components

- **Buttons**:
  - *Primary*: Flat `#1A1A1A` fill, `#FFFFFF` text in uppercase `label-lg`, `0px` radius, `1rem` vertical padding. Hover transitions to `#333333`.
  - *Secondary / Outline*: Transparent fill, `1px solid #1A1A1A`, `#1A1A1A` text. Hover transitions to fill `#1A1A1A` with `#FFFFFF` text.
  - *Text Action*: Understated inline text with a 1px border baseline offset by 4px.

- **Product Cards**:
  - Minimal container using `#FAF9F6` or `#FFFFFF`. No shadows, zero padding around imagery.
  - Single-line product title in `body-md`, muted price below in `secondary_color_hex`. Quick-add reveals as a silent bottom bar on desktop hover.

- **Form Fields & Inputs**:
  - Border-bottom only: `1px solid #E5E0D8`, transitioning to `1px solid #1A1A1A` on focus. No surrounding box.
  - Transparent backgrounds. Floating uppercase labels in `caption` style.

- **Checkboxes & Radios**:
  - Square check indicators (`14px × 14px`) with `1px solid #1A1A1A` border. Checked state is an internal solid black square with a 2px inset gap.

- **Filter Chips & Size Selectors**:
  - Rectangular blocks bordered with `1px solid #E5E0D8`. Selected state renders with a solid `#1A1A1A` border or filled dark tone with white text. Disabled sizes show a diagonal 1px slash across the cell.

- **Slide-out Cart & Drawers**:
  - Full-height monolithic drawer pinned to viewport right, `#FFFFFF` fill, bounded by a left `1px solid #E5E0D8` border.