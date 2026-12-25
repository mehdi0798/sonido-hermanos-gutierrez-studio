# SONIDO — Hermanos Gutiérrez 3D Electric Guitar Studio

An interactive desktop-ready 3D Electric Guitar learning studio dedicated to **Hermanos Gutiérrez**, combining **Songsterr-style multi-row tablature**, **Blender-inspired seamless `SkinnedMesh` 3D animated hands** on a right-handed vintage sunburst electric guitar, **synchronized clean vintage electric guitar audio synthesis**, and **22 full dual-guitar arrangements** across both ***El Bueno Y El Malo*** (2022) and ***Eternamente*** (2021, featuring ***Esperanza***).

---

## Albums & Complete Tracklists (22 Songs · 7,152 Tab Notes)

> **Discography note:** ***El Bueno Y El Malo*** (2022, Easy Eye Sound) has **10 official studio tracks**, while ***"Esperanza"*** is Track #1 on their **12-track** anthology album ***Eternamente*** (2021). Both complete albums are included so every song is right at your fingertips.

### 1. *El Bueno Y El Malo* (2022 — 10 Tracks)
| # | Track | Key | BPM | Time | Tuning |
|---|-------|-----|-----|------|--------|
| 01 | **El Bueno Y El Malo** | E Minor | 64 | 4/4 | Standard (`E A D G B e`) |
| 02 | **Hermosa Drive** | F# Minor | 93 | 4/4 | Standard |
| 03 | **Los Chicos Tristes** | C Minor | 88 | 4/4 | Standard |
| 04 | **Thunderbird** | D Minor | 114 | 4/4 | Standard |
| 05 | **Cielo Grande** | G Minor | 81 | 4/4 | Standard |
| 06 | **Tres Hermanos** *(feat. Dan Auerbach)* | C Minor | 95 | 4/4 | Standard |
| 07 | **Pueblo Man** | G Minor | 85 | 4/4 | Standard |
| 08 | **La Verdad** | D Minor | 90 | 4/4 | **Drop D** (`D A D G B e`) |
| 09 | **Los Amantes** | F# Minor | 115 | **3/4 Waltz** | Standard |
| 10 | **Dorado Valley** | A Minor | 105 | 4/4 | Standard |

### 2. *Eternamente* (2021 — 12 Tracks, opening with *Esperanza*)
| # | Track | Key | BPM | Time | Tuning |
|---|-------|-----|-----|------|--------|
| 01 | **Esperanza** *(40-bar flagship transcription)* | G Minor | 176 | 4/4 | Standard |
| 02 | **El Jardín** | F Minor | 95 | 4/4 | Standard |
| 03 | **Hijos Del Sol** | A Minor | 135 | 4/4 | Standard |
| 04 | **El Mar** | C# Minor | 90 | 4/4 | Standard |
| 05 | **Western Bronco** | E Minor / B Minor | 104 | 4/4 | Standard |
| 06 | **Mi Amor** | A Minor | 136 | 4/4 | Standard |
| 07 | **El Camino De Mi Alma** | D Major / B Minor | 90 | 4/4 | Standard |
| 08 | **Cerca De Ti** | B Minor | 80 | 4/4 | Standard |
| 09 | **Hombre Honrado** | E Minor | 96 | 4/4 | Standard |
| 10 | **El Sol Avenue** | E Minor / G Major | 96 | 4/4 | Standard |
| 11 | **Hoy Como Ayer** | F Minor | 86 | 4/4 | Standard |
| 12 | **Nuevo Mundo** | B Minor | 82 | 4/4 | Standard |

---

## Key Features

- **Blender-Style 3D Vintage Electric Guitar & Seamless `SkinnedMesh` Hands**:
  - Right-handed 2-tone Vintage Tobacco Sunburst solid-body electric guitar with tortoiseshell pickguard, chrome neck & staggered-pole bridge single-coil pickups, ashtray saddle bridge, knurled Volume/Tone knobs, 3-way selector, 20-fret rosewood fretboard, 6-in-line chrome headstock tuners, and physically vibrating nickel-wound strings.
  - Continuous tubular `THREE.SkinnedMesh` articulated Left (fretting) and Right (picking/strumming) hands with 3-bone `THREE.Skeleton` smooth weight-blending, procedural skin PBR maps, analytical finger IK, barre chords, slides, bends, hammer-ons/pull-offs, vibrato, lookahead anticipation, and Blender-style softbox studio lighting with tight `2048×2048` contact shadows.
  - **Interactive Click-to-Zoom**: Click directly on the **Left Hand** (live neck-tracking close-up), **Right Hand** (pickups/picking close-up), or background/**Full Guitar** — or use the 3 zoom buttons (`1` / `2` / `3`).
- **Songsterr-Style Multi-Row Tablature**:
  - Clean 4-bars-per-row dark tab sheet with crisp white fret numbers directly on the 6 string lines, rhythmic stems & horizontal eighth/sixteenth beams, dotted durations, tie arcs, `X` muted chops, slides (`/` `\`), hammer-on/pull-off slurs, vibrato waves, section jump pills, clickable note seeking, and a synchronized vertical playhead.
  - Instant switching between **Lead Guitar (Alejandro Gutiérrez)** and **Rhythm Guitar (Estevan Gutiérrez)** while hearing both guitars mixed cleanly together.
- **Clean Vintage Electric Guitar Web Audio Engine & Tuner**:
  - Physical magnetic single-coil pickup modeling + warm Fender Blackface-style tube amp & 12" Jensen cab simulation + Hermanos Gutiérrez Desert FX rack (convolution **Spring Reverb**, **Optical Tremolo**, **Analog Slapback Delay**, Neck↔Bridge tone blend, Lead/Rhythm volume & mute) with output-latency-compensated audio-visual sync.
  - Built-in **Electric Guitar Tuner** supporting both reference string playback and real-time YIN microphone pitch detection (`Standard` and `Drop D`).

---

## Quick Start

### Option 1 — One-Click Desktop App (Windows)
Double-click **`Launch Guitar Studio.bat`** to launch SONIDO in a clean standalone desktop app window.

### Option 2 — Developer / Terminal Commands
```bash
npm install
npm run dev          # Live studio at http://localhost:5173
npm run build        # Typecheck + production bundle
npm run verify:tabs  # Validate all 22 songs (956 track-measures / 7,152 notes)
```

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `←` / `→` | Step backward / forward beat-by-beat |
| `R` | Restart song |
| `L` | Toggle A–B measure loop |
| `1` / `2` / `3` | Zoom **Left Hand** / **Full Guitar** / **Right Hand** |
| `Esc` | Clear chord preview / close popover |
