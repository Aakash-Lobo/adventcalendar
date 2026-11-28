# Asset provenance

Every visual and audio asset in the scene is original to this repository. No third-party artwork, photographs, or audio files are bundled.

## Artwork (Phase 4)

| Asset | Where | Provenance |
|---|---|---|
| Cabinet, drawers, outer panels, cornice | `src/app/scene/Cabinet.tsx`, `scene.module.css`, `src/app/calendar/calendar.module.css` | Original CSS 3D construction. Layout, material, and drawer order follow the user-supplied references in `references/` (composition guidance only). |
| Panel engravings (townhouses, heart tree), cover emblem, drawer-24 wreath | `src/app/scene/PanelArt.tsx`, `src/app/calendar/CalendarApp.tsx` | Original SVG line art drawn in code. |
| Quilted and foliage drawer motifs | `src/styles/themes.css` | Original inline SVG patterns. |
| Abstract dove | `src/app/scene/Dove.tsx` | Original SVG. |
| Folded-paper heart tree, street lamp, gifts | `src/app/scene/Props.tsx` | Original SVG, after the references' paper-craft staging. |
| Theatre curtain sign-in (velvet halves, valance, fringe, split embroidered heart) | `src/app/scene/Curtain.tsx`, `curtain.module.css`, `src/app/LoginScene.tsx` | Original CSS gradients and SVG drawn in code (added 2026-11-28). |
| Blue-hour village, stars, bokeh, fairy lights, snow, sparkles | `src/app/scene/SceneBackdrop.tsx`, `src/app/scene/Village.ts` | Original; the village is generated deterministically in code. Snow is drawn on a canvas at runtime. |

The references' brand wordmark, screenshot controls, and duplicated numerals are not reproduced.

## Game artwork (Phase 5)

| Asset | Where | Provenance |
|---|---|---|
| Nine built-in illustrations (heart ornament, candle, gift, snowflake, dove, heart tree, bell, mistletoe, winter village) used for memory cards and the picture-puzzle fallback | `src/app/calendar/games/Illustration.tsx` | Original SVG drawn in code. |
| Hidden-objects village scene and its six objects | `src/app/calendar/games/HiddenObjects.tsx` | Original SVG drawn in code. |
| Decorating tree, heart ornaments, heart topper | `src/app/calendar/games/TreeDecorating.tsx` | Original SVG drawn in code. |
| Memory card backs | `src/app/calendar/games/Memory.tsx`, `games.module.css` | Original; reuse the theme's drawer motif. |

Test photos in games are the existing synthetic gradients in `content/fixtures/media/`.

## Audio (Phase 4, optional, off by default)

| Sound | Provenance |
|---|---|
| Piano loop | Original composition (F major: Fmaj7 – Dm7 – B♭maj7 – C), synthesized in the browser with the Web Audio API in `src/app/scene/audio.ts`. |
| Drawer slide, drawer close, reveal chime, curtain swish | Synthesized at runtime with the Web Audio API (`src/app/scene/audio.ts`). |

No audio files are downloaded or bundled, so no licence applies.

## Fonts

Bodoni Moda and Source Sans 3, self-hosted through `@fontsource-variable` packages under the SIL Open Font License 1.1.

## Example couple media (Phase 6, synthetic)

The second fictional couple's files in `content/examples/second-couple/media/` are original and synthetic, made for tests only:

| File | How it was made |
|---|---|
| `example-rings.png`, `example-stripes.png` | Generated programmatically (concentric rings and diagonal stripes), 480 × 480 PNG. |
| `example-chime.mp3` | A 2.5-second two-tone sine chime (880 Hz and 1318.5 Hz) generated with FFmpeg's `sine` source. |

These are content files for previews and tests; they are never bundled into the application.
