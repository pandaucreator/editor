# Playable prototype

This branch adds a separate browser game entry at `/game.html`. The existing map editor entry remains `/`.

## Included
- PlayCanvas scene with a small industrial test arena
- controllable tank hull, independently aimed turret and cannon
- WASD/arrow movement, pointer aiming, click/space firing
- training bots, projectile hit detection, health, score and respawn
- local solo play; no account or network dependency

## Not yet included
- authoritative multiplayer, public/private rooms, invites, matchmaking
- persistence, identity, chat moderation, anti-cheat, payments
- production art/audio, verified classic map import, mobile controls

## Run locally
Install the existing dependencies, then run Vite directly with `npx vite --host 0.0.0.0` (not the npm `dev` lifecycle alias until its asset-sync pre-hook is made safe). Open `/game.html`.

The TO-Assets archive is not bundled: its redistribution rights are unverified. Current hull/turret visuals are procedural placeholders.
