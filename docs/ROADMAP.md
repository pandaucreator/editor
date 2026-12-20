# Tanki Classic roadmap

## Phase 0 — Repository foundation
- [x] Inspect the editor repository and its standalone build constraints.
- [x] Create an isolated implementation branch.
- [ ] Add and validate CI for the existing editor.
- [ ] Record asset provenance and rights status.
- [ ] Decide whether this fork remains editor-first or becomes the main game monorepo.

## Phase 1 — Playable offline prototype
- [ ] Select one map whose format and asset rights are verified.
- [ ] Implement tank chassis movement and camera.
- [ ] Implement turret aiming and firing.
- [ ] Implement collision, damage feedback, and respawn.
- [ ] Add a basic HUD and match timer.

## Phase 2 — Multiplayer vertical slice
- [ ] Define versioned client/server protocol.
- [ ] Add authoritative battle simulation.
- [ ] Support at least two simultaneous browser clients.
- [ ] Add room lifecycle, player join/leave, and reconnection.
- [ ] Test latency, packet loss, and server-side validation.

## Phase 3 — Public and private rooms
- [ ] Public lobby discovery.
- [ ] Private room creation and invite codes.
- [ ] Team assignment and match start.
- [ ] Match results and basic player profile.

## Phase 4 — Classic content and progression
- [ ] Verify 2009–2011 provenance for each shipped content item.
- [ ] Add only rights-cleared classic maps, models, paints, and sounds.
- [ ] Add cosmetic inventory and persistence.
- [ ] Keep gameplay fair; avoid paid combat advantages.

## Phase 5 — Website and commercial readiness
- [ ] Landing page and account management.
- [ ] Store catalogue and permanent cosmetic purchases.
- [ ] Subscription entitlement lifecycle if approved.
- [ ] Payment-provider test and production verification.
- [ ] Privacy, terms, refund, support, and age-safety processes.

## Phase 6 — Launch and scale
- [ ] Staging load test and security review.
- [ ] Production monitoring, backups, and rollback.
- [ ] Launch in one region and measure actual player latency.
- [ ] Add additional regions based on player distribution and demand.

## Definition of first playable milestone

A player can open the browser game, load one verified classic map, drive and aim a tank, fire at a target, take damage, and respawn. The existing map editor continues to work independently.
