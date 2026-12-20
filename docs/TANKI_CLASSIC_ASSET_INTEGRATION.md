# Tanki Classic asset integration baseline

This branch replaces the training tank's box-and-cylinder appearance with the archived classic Hornet and Smoky 3DS models, and uses the editor fork's Arena map XML as the source of arena placement data.

## Sources pinned for this implementation

- Game/editor baseline: https://github.com/pandaucreator/editor
- Asset archive: https://github.com/pandaucreator/TO-Assets
- TO-Assets source revision: `55f1377054177d1bdaaf19dfae56cb98b02a5303`
- Hull: `Hulls/hornet/old/m0/hull.3ds` and `Hulls/hornet/old/m0/details.png`
- Turret: `Turrets/smoky/old/m0/turret.3ds` and `Turrets/smoky/old/m0/details.png`
- Arena layout: `public/maps/summer/arena_old_summer.xml` from the editor repository.

The old M0 variants are selected as the initial visual baseline because this project targets the 2009–2011 Tanki Classic period. The folder name is a clue, not proof of the exact historical date; visual/era verification is still required.

## What this branch changes

- Reuses the editor fork's 3DS parser and PlayCanvas mesh builder.
- Loads the pinned Hornet and Smoky models and their detail textures at runtime.
- Keeps the existing movement, turret aiming, shooting, bots, health and respawn code.
- Uses the editor fork's Arena XML prop coordinates to build an arena layout and collision proxies.

## Known limitations before calling the game asset-complete

- The arena currently uses geometry proxies positioned from the real Arena XML. It does **not yet** render the original map's complete prop-library meshes and textures.
- Tank model pivot, scale, orientation, and texture appearance still require visual QA in a real browser. The existing primitive tank remains as a fallback if a remote asset fails to load.
- This is the first asset integration pass, not a claim of exact 2010 client fidelity.
- The source archive README invites hobbyist use, but no formal licence file was found. Do not treat that as permission for commercial redistribution. Obtain written permission / a clear licence before a commercial release.

## Verification checklist

1. CI TypeScript check and Vite production build pass.
2. Hosted game loads the remote 3DS models and textures without CORS or 404 errors.
3. Hornet and Smoky pivots, scale, and orientation are visually correct.
4. Arena layout matches the editor XML well enough for solo movement and bot combat.
5. Convert and integrate original arena prop-library assets before describing the map as fully authentic.
