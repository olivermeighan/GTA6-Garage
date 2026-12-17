# Leonida Vehicle Lab (GTA VI Garage)

A fan-made, GitHub-ready vehicle build configurator starter built with React, Vite and Three.js.

## Features
- Searchable/filterable vehicle catalogue with editable seed data.
- Vehicle build settings for performance, bodywork, wheels, interior and cosmetics.
- Paint colour, secondary colour, finish and wrap selections.
- Three.js 3D showroom with 360-degree rotation. Load your own `.glb` / `.gltf` vehicle model for a real model preview; without one, the app displays a generic placeholder vehicle.
- Mod shop directory seeded with community-guide shop names/specialties.
- Save builds locally and export your catalogue/builds to JSON.
- Responsive layout for desktop and mobile.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy to GitHub Pages

The app is Vite-based. Set `base` in `vite.config.js` to `'/REPOSITORY-NAME/'` if deploying to a project page, then use a GitHub Actions workflow for Pages.

## Important data notes
- The bundled vehicle list is deliberately a small seed/example set, **not a complete verified GTA VI vehicle catalogue**.
- The performance numbers and upgrade deltas are illustrative UI estimates, not measured in-game stats.
- The shop directory is community-guide-derived and should be checked against the live game. It is not official Rockstar data.
- A true car-specific 360° preview requires a corresponding 3D model. This project does not bundle Rockstar game models, textures, or copyrighted assets. Use models and textures you have the rights to use.
- The wrap selector currently stores a selected design preset; realistic wrap projection requires UV-mapped vehicle models and texture assets.

## Suggested next data structure
Each vehicle should have a verified record with: in-game name, manufacturer, class, stock stats, specialist shop, available parts by shop, option IDs, price, stat deltas, image/model asset path, and source/verification status.

Fan-made project. Not affiliated with Rockstar Games or Take-Two Interactive.


## Build comparison

Save multiple configurations from the Garage, tick the builds you want to compare, then open **Compare**. The comparison view supports up to four builds and shows side-by-side visual colour previews, estimated performance bars, finish/wrap details, upgrade counts and a modification-by-modification breakdown.
