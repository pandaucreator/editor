# Tanki Classic — original asset integration

## Source baselines

- Game/editor engine baseline: https://github.com/pandaucreator/editor
- Original art/audio source: https://github.com/pandaucreator/TO-Assets
- Asset source revision pinned by the prototype: `55f1377054177d1bdaaf19dfae56cb98b02a5303`

## Integrated in this milestone

- Hornet hull model: `Hulls/hornet/m0/hull.3ds`
- Hornet hull texture/lightmap resources from the same folder, resolved by the 3DS loader.
- Smoky turret model: `Turrets/smoky/m0/turret.3ds`
- Smoky texture/lightmap/fire/shot resources from the same folder, where referenced by the model.
- Original battle building meshes: `Battle/Maps/Buildings/bot1_6.3ds`, `comb.3ds`, `porch1.3ds`, `wtile_1.3ds`.

The browser loads these files directly from the pinned TO-Assets revision. This avoids silently substituting hand-built geometry for the source models. A visible fallback tank is kept only while the original models load; a load failure is reported in the HUD and console.

## Still outstanding

- The `.tara` map libraries are archive/container files, not directly loadable Three.js scenes. They need format inspection and a dedicated importer before claiming an original battle map is running.
- Map props in this milestone are source 3DS meshes placed in a test-range layout; this is not yet a faithful reconstruction of a named classic map.
- Turret fire/projectile effects and sounds need in-game hookup and visual/audio review.
- Model axis, scale, texture UVs and lighting require browser QA against the original asset previews.
- Asset archive README permits hobbyist projects, but does not grant a verified commercial redistribution licence. Obtain permission before commercial use.

## Validation

The build checks TypeScript and Vite bundling. A successful build/deployment does not replace visual QA in a real browser. Multiplayer remains out of scope until the solo asset-based game is verified.
