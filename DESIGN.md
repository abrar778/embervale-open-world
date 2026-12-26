---
version: alpha
name: Embervale — Lanterns of the Ninth Vale
description: Vivid festival open world; dense props, lantern-gold route, HUD text readable at 768x480 cover shrink.
colors:
  primary: "#FFD166"
  secondary: "#2EC4B6"
  tertiary: "#FF9F43"
  neutral: "#FFF7E6"
  surface: "#08202B"
  on-surface: "#FFF7E6"
  error: "#E63946"
  sky: "#25B7DD"
  terrain: "#38B000"
  route: "#FFC400"
  umbral: "#7B2CBF"
  panel: "#04161F"
  panel-text: "#FFF8E7"
  panel-muted: "#BFEFE2"
  focus: "#FFD60A"
typography:
  headline-lg: { fontFamily: Georgia, fontSize: 34px, fontWeight: 700, lineHeight: 1.05 }
  headline-md: { fontFamily: Georgia, fontSize: 27px, fontWeight: 700, lineHeight: 1.08 }
  body-md: { fontFamily: Arial, fontSize: 16px, fontWeight: 400, lineHeight: 1.4 }
  body-sm: { fontFamily: Arial, fontSize: 14px, fontWeight: 400, lineHeight: 1.45 }
  label-md: { fontFamily: Arial, fontSize: 12px, fontWeight: 800, lineHeight: 1.3, letterSpacing: 0.14em }
  label-sm: { fontFamily: Arial, fontSize: 11px, fontWeight: 800, lineHeight: 1.3, letterSpacing: 0.08em }
rounded: { sm: 8px, md: 13px, lg: 18px, xl: 24px, full: 9999px }
spacing: { xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 40px }
motion:
  state-change: { duration: 140ms, delay: 0ms, timingFunction: ease-out }
  surface-enter: { duration: 250ms, delay: 0ms, timingFunction: cubic-bezier(0.2, 0, 0, 1) }
  surface-exit: { duration: 150ms, delay: 0ms, timingFunction: cubic-bezier(0.3, 0, 1, 1) }
components:
  hud-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.panel-text}"
    rounded: "{rounded.lg}"
    padding: 16px
  quest-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.panel-text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 16px
  dialog-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.panel-text}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.lg}"
    padding: 20px
  codex-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.panel-text}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: 14px
  boss-bar:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.neutral}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  minimap:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    padding: 8px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#432806"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 14px
    height: 52px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.neutral}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 14px
    height: 52px
---

## Overview

Embervale is a dense, saturated festival valley read in four proof shots:
cover traversal, labeled map, NPC/codex harbor, and umbral boss arena.
Density lives in foreground, midground, and background props; hierarchy
stays hero first, route second, HUD text third, scenery fourth. The cover
must still read at 768x480: hero, cart, golden route arrows, quest title,
scope strip, and minimap.

## Colors

Lantern gold `{colors.primary}` is the single route/action color. Teal
`{colors.secondary}` marks water, stamina, and calm information. Ember
orange `{colors.tertiary}` marks rewards and danger-adjacent warmth. HUD
panels use near-opaque `{colors.panel}` backing so `{colors.panel-text}`
and `{colors.panel-muted}` pass WCAG AA over bright terrain; never put
small text directly on grass, sky, or fog. Umbral violet is reserved for
the shrine, fog wall, and Warden so the boss shot reads as a different biome.

## Typography

Georgia carries story titles and dialog; Arial carries HUD labels and body
copy for shrink readability. Quest title is headline-md or larger, quest
body is body-md, scope strip is label-sm minimum with no truncation, codex
rows stay at least 12.5px. Letter-spacing is for kickers only, never body.

## Layout

Quest tracker top-left, compass top-center, minimap top-right, status
bottom-left, dialog bottom-center, boss bar bottom-center with its own dark
backing. Panels never overlap the hero's head in staged shots. Spacing uses
the 4/8/16/24 scale; click targets in menus are at least 48px tall.

## Elevation & Depth

Dark glass panels with a 1px lantern-gold border and soft shadow sit above
the saturated world. In-world depth comes from warm key light, emissive
windows/lanterns, fog, and layered props, not from washing the scene pale.

## Shapes

Gently rounded panels (13–24px), pill prompts and boss track, circular
minimap. Route guidance is a chevron arrow with a dark outline, never a
bare diamond. Slam telegraph is a red ring on the ground around the hero.

## Motion & Micro-interaction

UI transitions use the motion tokens. Route chevrons bob gently, lanterns
flicker, particles drift. `prefers-reduced-motion` disables CSS transitions,
screen shake, and heavy particle drift while keeping essential feedback
(HP, boss bar, quest progress) instant and visible.

## Voice & Content Strategy

Short storybook labels with exact counts: "9 LANDMARKS · 6 QUESTS ·
30 SHARDS · CART & BOAT". Buttons are verbs ("Enter the Vale", "Resume").
Quest text names the place, action, and traversal ("drive the brass cart").

## Components

Quest panel, dialog, codex, minimap, boss bar, and menu buttons follow the
component tokens above and the CSS custom properties in `game/src/style.css`
(`--ev-panel`, `--ev-gold`, `--ev-teal`, `--ev-text`, `--ev-muted`,
`--ev-focus`). Map labels are white 18.5px Arial with a dark stroke over
contrasting biome zones; the golden route is a thick dashed line with glow.

## Do's and Don'ts

Do keep hero and cart the largest foreground subjects on the cover. Do keep
panel backing dark enough for AA text over any terrain. Do show route,
landmark, task, and traversal in every proof shot. Don't shrink HUD text to
fit more props. Don't let a blank cart side, pillar, or signpost occlude the
hero, NPC, boat, or boss. Don't use violet outside umbral contexts, and
don't add network fonts, images, or scripts — the game is fully offline.
