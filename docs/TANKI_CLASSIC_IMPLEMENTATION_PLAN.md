# Tanki Classic implementation plan

## Purpose

Evolve this repository's classic-era map-editor foundation into a browser-playable multiplayer tank game while preserving the editor as a working standalone tool.

The target experience is inspired by Tanki Online's 2009–2011 era. The project must not silently import later-era gameplay, equipment, maps, progression systems, or visual assets. Any historically sourced assets must have documented redistribution and commercial-use rights before they ship in a public or paid build.

## What this repository currently provides

The upstream project describes itself as a browser map editor ported from the original 2010 AIR level editor, implemented in TypeScript and PlayCanvas. It includes classic prop libraries, a bundled summer map set, spawn/bonus/CTF functional props, map import/export, and editor tooling.

It is not, by itself, a complete playable multiplayer game. The game client, authoritative battle service, matchmaking, account system, inventory, and payment service are separate implementation work.

## Non-negotiable repository safeguards

1. Preserve the current editor entry point and its existing asset layout.
2. Do not replace or rename the root package, Vite configuration, TypeScript configuration, or existing editor source as part of the initial foundation.
3. The existing `predev`, `prebuild`, and `prepreview` hooks run `scripts/sync-assets.mjs`. In a standalone checkout that script expects a monorepo asset layout two directories above the editor package and can delete/rebuild `public/`. Do not invoke those npm lifecycle scripts until the asset-sync assumptions have been reconciled.
4. Use the safe standalone checks documented by the project: `npx tsc --noEmit` and `npx vite build`.
5. Keep credentials, private keys, payment secrets, and production environment files out of Git.
6. Treat all existing historical assets as rights-unverified until ownership/licensing is confirmed.

## Target architecture

The target should be introduced incrementally. Do not move the current editor into a new monorepo layout before verifying its build and asset pipeline.

- **Editor:** retain the existing root application as the map editor.
- **Game client:** PlayCanvas + TypeScript browser client, reusing only verified compatible map/asset formats.
- **Game API:** Node.js service for authentication, profiles, inventory, room discovery, invitations, purchases, and player progression.
- **Battle service:** authoritative real-time simulation using WebSockets and a room framework such as Colyseus.
- **Persistence:** PostgreSQL for durable records; Redis for ephemeral room/matchmaking state where operationally justified.
- **Asset delivery:** object storage/CDN for immutable versioned map, model, texture, and audio assets.

A future monorepo layout may use `apps/editor`, `apps/game-client`, `apps/website`, `services/api`, `services/battle`, and `packages/shared`. Before adopting it, decide whether this repository is intended to remain a fork of the editor package or become the main Tanki Classic monorepo. Keep the upstream editor relationship clear either way.

## Gameplay authority and networking

The browser is an untrusted presentation/input client. The server owns player movement validation, firing cadence, projectile simulation or hit validation, damage, respawns, scores, team assignment, match timers, and final results.

Initial multiplayer target:
- 8–12 players per room for the first load and latency tests.
- Public room browser and private rooms with invite codes/links.
- Reconnection to an active room.
- Server-side validation of all combat and scoring events.
- Rate limits, room capacity enforcement, and basic abuse reporting.

Build a small vertical slice before implementing a large feature catalogue:
1. Load one verified classic map.
2. Spawn and move a tank.
3. Aim and fire with server-authoritative hit/damage handling.
4. Respawn and track a simple match score.
5. Join the same room from multiple browser sessions.
6. Reconnect after a temporary disconnect.

## Classic content scope

Create a content register with source, date/era, format, checksum, rights status, and intended use for each map, model, texture, paint, sound, and UI asset. Tag content as:
- `verified-2009-2011`
- `era-unverified`
- `later-era-excluded`
- `rights-pending`

Do not present unverified content as historically authentic. Do not redistribute copyrighted assets commercially without a suitable licence or permission.

## Suggested first implementation sequence

### Foundation
- Protect the existing editor build and committed `public/` assets.
- Add CI that runs the safe TypeScript and Vite commands directly.
- Document architecture, asset rights, and deployment boundaries.
- Create a separate feature branch for all new work.

### Playable vertical slice
- Add a separately buildable game-client package only after deciding the repository layout.
- Load a single test map and one tank model.
- Implement local controls, camera, collision and HUD.
- Add a local battle server and shared protocol types.
- Verify two or more clients in one authoritative room.

### Online services
- Add account/profile APIs and room discovery.
- Add private rooms and invite links.
- Add durable inventory and cosmetics after gameplay stability.
- Add payments only after merchant/provider eligibility, legal classification, and asset rights are reviewed.

## Acceptance criteria for the first foundation change

- The existing editor files and scripts are not modified.
- The new implementation/deployment documents are present.
- CI uses the safe standalone build commands and does not run the dangerous npm pre-hooks.
- No production secrets or unlicensed assets are added.
- The change is isolated on `feature/tanki-classic-foundation`.
