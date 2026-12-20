# External asset source assessment: TO-Assets

Source repository: https://github.com/pandaucreator/TO-Assets
Observed default branch: `main`
Assessment date: 2026-12-20

## Decision

Treat this repository as a candidate archival source for gap-filling and comparison, not as an automatically trusted production dependency. Do not bulk-copy it into the game or editor. Select individual files only after format, era, integrity, provenance, and licence checks.

The source README says the archive is intended for hobbyist projects and notes that some content may be missing or corrupted. No LICENSE, COPYING, or NOTICE file was present at the repository root or in the inspected recursive file tree. The hobbyist-use statement is not a clear commercial redistribution licence. Tanki Classic's planned commercial use therefore requires explicit written permission or another verifiable licence before any of these files are shipped.

## Repository inventory observed

The inspected tree contained approximately 2,155 files and 476 MB of file content.

- **Hulls:** eight named families: Dictator, Hornet, Hunter, Mammoth (folder spelled `mamoth`), Titan, UFO, Viking, and Wasp. The folders include `old` variants and multiple module levels (`m0`–`m3`), with 3DS models, detail textures, lightmaps, and previews.
- **Turrets:** folders include Firebird, Freeze (folder spelled `frezee`), Isida, Railgun, Ricochet, Shaft, Smoky, Snowman, Terminator, Thunder, and Twins. Many contain old and newer model/texture variants and firing/effect assets.
- **Map-related content:** 150 files matched map/library extensions in the inspected path set, including many `.tara` prop-library archives and XML library descriptors under `Battle/Maps`. The scan did not find standalone `.lvl`, `.map`, or map XML files there. These are useful potential building blocks, not evidence that the repository supplies complete playable maps.
- **Other content:** battle pickups, supply icons/effects, sounds, music, and UI icons are present.

The editor fork currently has 53 bundled summer map XML files and, in the inspected tree, no standalone hull or turret 3DS/OBJ/GLB/GLTF model files. This makes the archive potentially useful for a future tank-model prototype, while its map libraries should be assessed for compatibility with the editor's existing asset and map formats.

## Era filtering for Tanki Classic

The project's target is the 2009–2011 period. Folder names such as `old` are clues, not proof of historical date or authenticity. For every candidate asset:

1. Record the exact source path, source commit SHA, file SHA-256, and retrieval date.
2. Record the named tank/turret/map, model level, and whether it is an `old` variant.
3. Verify the asset against dated 2009–2011 references or known client data.
4. Mark uncertain items `era-unverified`; exclude known later-era content.
5. Check model scale, orientation, pivots, texture references, transparency, animation/effect dependencies, and compatibility with the PlayCanvas import pipeline.
6. Run integrity checks and a visual review before accepting it.

Do not assume every item in this archive is from the target era. In particular, special/event items and later equipment must remain excluded unless their period authenticity is established.

## Integration rules

- Keep the original editor's committed `public/` assets intact.
- Do not add the entire 476 MB archive as a Git submodule, subtree, or copied directory.
- Prefer a small, reviewed asset manifest that references approved files and their provenance.
- Convert assets into a documented runtime format only in a separate pipeline; preserve original source files outside the production bundle where licensing permits.
- Never silently replace a map/editor asset with a similarly named archive file. Compare geometry, texture dependencies, and map compatibility first.
- If a candidate is missing or broken, record the gap and source candidate; do not ship it until approved.
- Maintain separate statuses: `candidate`, `format-verified`, `era-verified`, `rights-cleared`, and `approved-for-build`.

## Initial next steps

1. Build a side-by-side manifest for the current editor assets and this archive.
2. Select one basic hull and one early-era turret candidate for a non-distributed local prototype, subject to applicable permissions.
3. Inspect the `.3ds` geometry and texture dependencies, then test conversion/import in a disposable branch or fixture.
4. Investigate the `.tara` archive format and compare its contents to the editor's supported prop libraries.
5. Ask the archive maintainer for explicit permission covering modification, web distribution, and commercial use before public release.
