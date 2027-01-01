# ARCANA — 3D Rider–Waite–Smith Tarot Exhibition & Card Forge

An interactive 3D Tarot exhibition showcasing all **78 authentic 1909 Rider–Waite–Smith tarot plates** (public domain, illustrated by Pamela Colman Smith) alongside a live **3D Tarot Card Forge** studio built with React, TypeScript, Tailwind CSS, and Three.js.

## Features
- **3D Virtual Arcana Gallery:** 5-deck orbital carousel (*Major Arcana*, *Suit of Wands*, *Suit of Cups*, *Suit of Swords*, *Suit of Pentacles*) with lazy-loaded 3D collector cards, gilded edges, scroll/drag/keyboard navigation, and a centered card reading sanctuary with live 3D **Flip reverse `[F]`** and **Invert 180° `[R]`** animations.
- **Draw a Card:** Uniform 1-in-78 random draw across the complete Rider–Waite–Smith deck (upright or reversed).
- **3D Tarot Card Forge:** Real-time Canvas2D → PBR gold-foil compositor with customizable card stock, sacred geometry patterns, surrealist prints, ornate foil borders, editable title/numeral, 12 bespoke engraved sigils with an on-canvas 3D-projected circular transform gizmo, Undo/Redo, and `1024 × 1664` PNG export.

## Getting Started
```bash
npm install
npm run dev
```
